pipeline {
    agent any

    options {
        timestamps()
        disableConcurrentBuilds()
        buildDiscarder(logRotator(numToKeepStr: '15'))
        timeout(time: 45, unit: 'MINUTES')
    }

    parameters {
        choice(
            name: 'DEPLOY_TARGET',
            choices: ['local', 'aws-eks'],
            description: 'Target deployment environment (local kind/minikube or AWS EKS)'
        )
        string(
            name: 'AWS_REGION',
            defaultValue: 'ap-south-1',
            description: 'AWS region for ECR and EKS'
        )
        string(
            name: 'EKS_CLUSTER_NAME',
            defaultValue: 'order-platform-eks',
            description: 'Target EKS cluster name'
        )
        string(
            name: 'K8S_NAMESPACE',
            defaultValue: 'order-platform',
            description: 'Kubernetes namespace for deployment'
        )
        booleanParam(
            name: 'RUN_SONARQUBE',
            defaultValue: true,
            description: 'Run SonarQube code quality scan and wait for Quality Gate'
        )
    }

    environment {
        HELM_RELEASE       = 'order-platform'
        ECR_PRODUCT_REPO   = 'order-platform/product-service'
        ECR_ORDER_REPO     = 'order-platform/order-service'
        ECR_FRONTEND_REPO  = 'order-platform/frontend'
        SONAR_SERVER_NAME  = 'SonarQube'
        REPORTS_DIR        = "${WORKSPACE}/reports"
        MAVEN_OPTS         = '-Xmx1024m'
        TRIVY_SEVERITY     = 'HIGH,CRITICAL'
    }

    stages {
        stage('Checkout') {
            steps {
                checkout scm
                script {
                    env.GIT_SHORT_SHA = sh(script: 'git rev-parse --short=8 HEAD', returnStdout: true).trim()
                    env.IMAGE_TAG = "${env.GIT_SHORT_SHA}-${env.BUILD_NUMBER}"
                    env.GIT_BRANCH_CLEAN = (env.BRANCH_NAME ?: 'main').replaceAll('[^a-zA-Z0-9._-]', '-')
                    sh 'mkdir -p "${REPORTS_DIR}"'
                    echo "Building Order Platform | Tag: ${env.IMAGE_TAG} | Target: ${params.DEPLOY_TARGET}"
                }
            }
        }

        stage('Source Validation') {
            steps {
                sh '''
                    set -euo pipefail
                    echo "=== Validating repository structure ==="
                    for path in pom.xml services/product-service/pom.xml services/order-service/pom.xml \
                                services/product-service/Dockerfile services/order-service/Dockerfile \
                                frontend/Dockerfile frontend/nginx.conf \
                                helm/order-platform/Chart.yaml .gitleaks.toml; do
                        test -f "$path" || { echo "Missing required file: $path"; exit 1; }
                    done

                    echo "=== Validating shell scripts syntax ==="
                    for f in scripts/*.sh; do
                        bash -n "$f"
                    done

                    echo "=== Checking Dockerfiles for non-root USER ==="
                    for df in services/*/Dockerfile frontend/Dockerfile; do
                        grep -Eq '^USER [1-9][0-9]*' "$df" || { echo "Dockerfile must run as non-root numeric UID: $df"; exit 1; }
                    done

                    if command -v helm >/dev/null 2>&1; then
                        echo "=== Linting Helm chart ==="
                        helm lint helm/order-platform
                    fi

                    if command -v hadolint >/dev/null 2>&1; then
                        echo "=== Linting Dockerfiles with hadolint ==="
                        hadolint services/product-service/Dockerfile services/order-service/Dockerfile frontend/Dockerfile
                    else
                        echo "hadolint not installed; skipping optional Dockerfile lint."
                    fi
                '''
            }
        }

        stage('Gitleaks Secret Scanning') {
            steps {
                sh '''
                    set -euo pipefail
                    echo "=== Running Gitleaks secret scan ==="
                    gitleaks detect \
                        --source . \
                        --config .gitleaks.toml \
                        --no-banner \
                        --redact \
                        --report-format sarif \
                        --report-path "${REPORTS_DIR}/gitleaks-report.sarif"
                '''
            }
        }

        stage('Maven Build') {
            steps {
                sh '''
                    set -euo pipefail
                    echo "=== Compiling and packaging microservices ==="
                    mvn -B clean package -DskipTests -DskipITs
                '''
            }
        }

        stage('Unit and Integration Testing') {
            steps {
                sh '''
                    set -euo pipefail
                    echo "=== Running unit tests, integration tests, and JaCoCo coverage ==="
                    mvn -B verify
                '''
            }
            post {
                always {
                    junit allowEmptyResults: false, testResults: 'services/*/target/surefire-reports/*.xml,services/*/target/failsafe-reports/*.xml'
                    archiveArtifacts artifacts: 'services/*/target/site/jacoco/**/*', allowEmptyArchive: true
                }
            }
        }

        stage('SonarQube Code Quality Scanning') {
            when {
                expression { return params.RUN_SONARQUBE }
            }
            steps {
                withSonarQubeEnv("${env.SONAR_SERVER_NAME}") {
                    sh '''
                        set -euo pipefail
                        echo "=== Executing SonarQube Maven analysis ==="
                        mvn -B sonar:sonar -Dsonar.projectKey=aws-end-to-end-cicd-pipeline
                    '''
                }
                timeout(time: 10, unit: 'MINUTES') {
                    waitForQualityGate abortPipeline: true
                }
            }
        }

        stage('Trivy Security Scanning') {
            steps {
                sh '''
                    set -euo pipefail
                    echo "=== Running Trivy filesystem SCA scan ==="
                    trivy fs \
                        --scanners vuln,misconfig \
                        --severity "${TRIVY_SEVERITY}" \
                        --ignore-unfixed \
                        --exit-code 1 \
                        --ignorefile .trivyignore \
                        --format table \
                        --output "${REPORTS_DIR}/trivy-fs-report.txt" \
                        .
                    cat "${REPORTS_DIR}/trivy-fs-report.txt"
                '''
            }
        }

        stage('Docker Image Build') {
            steps {
                script {
                    env.LOCAL_PRODUCT_IMAGE  = "order-platform/product-service:${env.IMAGE_TAG}"
                    env.LOCAL_ORDER_IMAGE    = "order-platform/order-service:${env.IMAGE_TAG}"
                    env.LOCAL_FRONTEND_IMAGE = "order-platform/frontend:${env.IMAGE_TAG}"
                }
                sh '''
                    set -euo pipefail
                    echo "=== Building hardened Docker images ==="
                    docker build --pull -t "${LOCAL_PRODUCT_IMAGE}"  -f services/product-service/Dockerfile .
                    docker build --pull -t "${LOCAL_ORDER_IMAGE}"    -f services/order-service/Dockerfile .
                    docker build --pull -t "${LOCAL_FRONTEND_IMAGE}" -f frontend/Dockerfile frontend

                    echo "=== Scanning built Docker images with Trivy ==="
                    trivy image --severity "${TRIVY_SEVERITY}" --ignore-unfixed --exit-code 1 --ignorefile .trivyignore "${LOCAL_PRODUCT_IMAGE}"
                    trivy image --severity "${TRIVY_SEVERITY}" --ignore-unfixed --exit-code 1 --ignorefile .trivyignore "${LOCAL_ORDER_IMAGE}"
                    trivy image --severity "${TRIVY_SEVERITY}" --ignore-unfixed --exit-code 1 --ignorefile .trivyignore "${LOCAL_FRONTEND_IMAGE}"
                '''
            }
        }

        stage('Docker Image Push to Amazon ECR') {
            when {
                expression { return params.DEPLOY_TARGET == 'aws-eks' }
            }
            steps {
                // Uses IAM Instance Profile / IRSA / OIDC Role attached to the Jenkins agent.
                // Never hardcode AWS access keys or secret keys in Jenkinsfiles or code.
                sh '''
                    set -euo pipefail
                    AWS_ACCOUNT_ID=$(aws sts get-caller-identity --query Account --output text)
                    ECR_REGISTRY="${AWS_ACCOUNT_ID}.dkr.ecr.${AWS_REGION}.amazonaws.com"

                    echo "=== Authenticating to Amazon ECR: ${ECR_REGISTRY} ==="
                    aws ecr get-login-password --region "${AWS_REGION}" \
                        | docker login --username AWS --password-stdin "${ECR_REGISTRY}"

                    PRODUCT_REMOTE="${ECR_REGISTRY}/${ECR_PRODUCT_REPO}:${IMAGE_TAG}"
                    ORDER_REMOTE="${ECR_REGISTRY}/${ECR_ORDER_REPO}:${IMAGE_TAG}"
                    FRONTEND_REMOTE="${ECR_REGISTRY}/${ECR_FRONTEND_REPO}:${IMAGE_TAG}"

                    docker tag "${LOCAL_PRODUCT_IMAGE}"  "${PRODUCT_REMOTE}"
                    docker tag "${LOCAL_ORDER_IMAGE}"    "${ORDER_REMOTE}"
                    docker tag "${LOCAL_FRONTEND_IMAGE}" "${FRONTEND_REMOTE}"

                    docker push "${PRODUCT_REMOTE}"
                    docker push "${ORDER_REMOTE}"
                    docker push "${FRONTEND_REMOTE}"

                    echo "${ECR_REGISTRY}" > "${REPORTS_DIR}/ecr_registry.txt"
                '''
            }
        }

        stage('Kubernetes Deployment') {
            steps {
                script {
                    if (params.DEPLOY_TARGET == 'aws-eks') {
                        sh '''
                            set -euo pipefail
                            ECR_REGISTRY=$(cat "${REPORTS_DIR}/ecr_registry.txt")
                            aws eks update-kubeconfig --region "${AWS_REGION}" --name "${EKS_CLUSTER_NAME}"
                            ./scripts/deploy.sh \
                                --env aws \
                                --namespace "${K8S_NAMESPACE}" \
                                --release "${HELM_RELEASE}" \
                                --tag "${IMAGE_TAG}" \
                                --registry "${ECR_REGISTRY}"
                        '''
                    } else {
                        sh '''
                            set -euo pipefail
                            if command -v kind >/dev/null 2>&1 && kind get clusters | grep -q '^order-platform$'; then
                                kind load docker-image "${LOCAL_PRODUCT_IMAGE}"  --name order-platform
                                kind load docker-image "${LOCAL_ORDER_IMAGE}"    --name order-platform
                                kind load docker-image "${LOCAL_FRONTEND_IMAGE}" --name order-platform
                            fi
                            ./scripts/deploy.sh \
                                --env local \
                                --namespace "${K8S_NAMESPACE}" \
                                --release "${HELM_RELEASE}" \
                                --tag "${IMAGE_TAG}"
                        '''
                    }
                }
            }
        }

        stage('Deployment Verification') {
            steps {
                sh '''
                    set -euo pipefail
                    ./scripts/verify.sh \
                        --namespace "${K8S_NAMESPACE}" \
                        --release "${HELM_RELEASE}"
                '''
            }
        }
    }

    post {
        always {
            archiveArtifacts artifacts: 'reports/**/*', allowEmptyArchive: true
            sh 'docker image prune -f >/dev/null 2>&1 || true'
        }
        failure {
            echo "Pipeline failed at tag ${env.IMAGE_TAG ?: 'unknown'}. Review stage logs and reports."
            script {
                if (currentBuild.currentResult == 'FAILURE' && env.IMAGE_TAG) {
                    sh '''
                        if command -v helm >/dev/null 2>&1 && helm status "${HELM_RELEASE}" -n "${K8S_NAMESPACE}" >/dev/null 2>&1; then
                            echo "Triggering automatic rollback check..."
                            ./scripts/rollback.sh --namespace "${K8S_NAMESPACE}" --release "${HELM_RELEASE}" || true
                        fi
                    '''
                }
            }
        }
        success {
            echo "CI/CD pipeline completed successfully for tag ${env.IMAGE_TAG} on ${params.DEPLOY_TARGET}."
        }
    }
}
