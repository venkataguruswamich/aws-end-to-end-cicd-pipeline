// Unified Multi-Cloud DevSecOps Jenkins Pipeline — Shopty (Order Platform)
// Supports: local-floci-compose | local-floci-kubernetes | aws | azure | gcp
// Legacy pipeline files (Jenkinsfile.local, Jenkinsfile.frontend.example) are kept as references.

pipeline {
    agent any

    options {
        timestamps()
        disableConcurrentBuilds()
        buildDiscarder(logRotator(numToKeepStr: '20'))
        timeout(time: 60, unit: 'MINUTES')
    }

    parameters {
        choice(
            name: 'DEPLOY_PLATFORM',
            choices: ['local-floci-compose', 'local-floci-kubernetes', 'aws', 'azure', 'gcp'],
            description: 'Target deployment platform'
        )
        choice(
            name: 'BUILD_COMPONENT',
            choices: ['all', 'backend', 'frontend'],
            description: 'Which application components to build, test, scan, and deploy'
        )
        choice(
            name: 'ENVIRONMENT',
            choices: ['dev', 'staging', 'production'],
            description: 'Deployment environment (production triggers a manual approval gate)'
        )
        string(
            name: 'IMAGE_TAG',
            defaultValue: '',
            description: 'Optional immutable image tag (leave blank for <short-git-sha>-<build-number>)'
        )
        string(
            name: 'K8S_NAMESPACE',
            defaultValue: 'order-platform',
            description: 'Kubernetes namespace for EKS / AKS / GKE / local Kubernetes deployments'
        )
        booleanParam(
            name: 'RUN_SONARQUBE',
            defaultValue: false,
            description: 'Run SonarQube code quality analysis and enforce Quality Gate'
        )
        // Local Floci
        string(
            name: 'FLOCI_ENDPOINT_URL',
            defaultValue: 'http://localhost:4566',
            description: '[local-floci-*] Floci AWS emulator endpoint (use host.docker.internal:4566 inside containers)'
        )
        // AWS
        string(
            name: 'AWS_REGION',
            defaultValue: 'ap-south-1',
            description: '[aws] AWS region for ECR and EKS'
        )
        string(
            name: 'AWS_ECR_REGISTRY',
            defaultValue: '',
            description: '[aws] Optional ECR registry URI (<account>.dkr.ecr.<region>.amazonaws.com); auto-detected via STS if blank'
        )
        string(
            name: 'EKS_CLUSTER_NAME',
            defaultValue: 'order-platform-eks',
            description: '[aws] Target Amazon EKS cluster name'
        )
        // Azure
        string(
            name: 'AZURE_SUBSCRIPTION_ID',
            defaultValue: '',
            description: '[azure] Azure Subscription ID'
        )
        string(
            name: 'AZURE_RESOURCE_GROUP',
            defaultValue: 'rg-shopty',
            description: '[azure] Azure Resource Group containing ACR and AKS'
        )
        string(
            name: 'AZURE_ACR_NAME',
            defaultValue: '',
            description: '[azure] Azure Container Registry name (without .azurecr.io)'
        )
        string(
            name: 'AKS_CLUSTER_NAME',
            defaultValue: 'aks-shopty',
            description: '[azure] Target AKS cluster name'
        )
        // GCP
        string(
            name: 'GCP_PROJECT_ID',
            defaultValue: '',
            description: '[gcp] Google Cloud Project ID'
        )
        string(
            name: 'GCP_REGION',
            defaultValue: 'asia-south1',
            description: '[gcp] GCP region for Artifact Registry and GKE'
        )
        string(
            name: 'GCP_ARTIFACT_REPOSITORY',
            defaultValue: 'order-platform',
            description: '[gcp] Artifact Registry Docker repository name'
        )
        string(
            name: 'GKE_CLUSTER_NAME',
            defaultValue: 'gke-shopty',
            description: '[gcp] Target GKE cluster name'
        )
    }

    environment {
        HELM_RELEASE       = 'order-platform'
        PRODUCT_REPO       = 'order-platform/product-service'
        ORDER_REPO         = 'order-platform/order-service'
        FRONTEND_REPO      = 'order-platform/frontend'
        SONAR_SERVER_NAME  = 'SonarQube'
        REPORTS_DIR        = "${WORKSPACE}/reports"
        MAVEN_OPTS         = '-Xmx1024m'
        TRIVY_SEVERITY     = 'HIGH,CRITICAL'
        // Configurable Jenkins Credential IDs (documented in docs/JENKINS_SETUP.md)
        AWS_CRED_ID        = 'aws-credentials'
        AZURE_CRED_ID      = 'azure-service-principal'
        GCP_CRED_ID        = 'gcp-service-account'
        SONAR_CRED_ID      = 'sonarqube-token'
    }

    stages {
        stage('1. Checkout Source Code') {
            steps {
                checkout scm
                script {
                    env.GIT_SHORT_SHA = sh(script: 'git rev-parse --short=8 HEAD', returnStdout: true).trim()
                    env.EFFECTIVE_TAG = (params.IMAGE_TAG?.trim()) ? params.IMAGE_TAG.trim() : "${env.GIT_SHORT_SHA}-${env.BUILD_NUMBER}"
                    env.BUILD_BACKEND  = (params.BUILD_COMPONENT in ['all', 'backend']).toString()
                    env.BUILD_FRONTEND = (params.BUILD_COMPONENT in ['all', 'frontend']).toString()
                    env.LOCAL_PRODUCT_IMAGE  = "${env.PRODUCT_REPO}:${env.EFFECTIVE_TAG}"
                    env.LOCAL_ORDER_IMAGE    = "${env.ORDER_REPO}:${env.EFFECTIVE_TAG}"
                    env.LOCAL_FRONTEND_IMAGE = "${env.FRONTEND_REPO}:${env.EFFECTIVE_TAG}"
                    sh 'mkdir -p "${REPORTS_DIR}"'
                    echo "=== Shopty CI/CD | Platform: ${params.DEPLOY_PLATFORM} | Component: ${params.BUILD_COMPONENT} | Env: ${params.ENVIRONMENT} | Tag: ${env.EFFECTIVE_TAG} ==="
                }
            }
        }

        stage('2. Validate Project Structure') {
            steps {
                sh '''
                    set -euo pipefail
                    for path in pom.xml docker-compose.yml .gitleaks.toml .trivyignore \
                                services/product-service/pom.xml services/product-service/Dockerfile \
                                services/order-service/pom.xml services/order-service/Dockerfile \
                                frontend/package.json frontend/Dockerfile frontend/nginx.conf \
                                helm/order-platform/Chart.yaml helm/order-platform/templates/frontend.yaml; do
                        test -f "$path" || { echo "ERROR: Missing required file: $path"; exit 1; }
                    done

                    for f in scripts/*.sh; do
                        bash -n "$f"
                    done

                    for df in services/*/Dockerfile frontend/Dockerfile; do
                        grep -Eq '^USER [1-9][0-9]*' "$df" || { echo "ERROR: Non-root numeric USER required in $df"; exit 1; }
                    done

                    if command -v helm >/dev/null 2>&1; then
                        helm lint helm/order-platform -f helm/order-platform/values-local.yaml
                        helm lint helm/order-platform -f helm/order-platform/values-prod.yaml
                    fi
                    if [ -f observability/docker-compose.yml ]; then
                        docker compose -f observability/docker-compose.yml config --quiet
                    fi
                    if command -v jq >/dev/null 2>&1 && [ -d observability/grafana/dashboards ]; then
                        for d in observability/grafana/dashboards/*.json; do
                            jq empty "$d"
                        done
                    fi
                    if command -v hadolint >/dev/null 2>&1; then
                        hadolint services/product-service/Dockerfile services/order-service/Dockerfile frontend/Dockerfile
                    else
                        echo "INFO: hadolint not installed; skipping Dockerfile lint."
                    fi
                '''
            }
        }

        stage('3. Check Required Tools') {
            steps {
                sh '''
                    set -euo pipefail
                    REQUIRED="git docker trivy curl"
                    if [ "${BUILD_BACKEND}" = "true" ]; then
                        REQUIRED="${REQUIRED} mvn"
                    fi
                    if [ "${BUILD_FRONTEND}" = "true" ]; then
                        REQUIRED="${REQUIRED} node npm"
                    fi

                    case "${DEPLOY_PLATFORM}" in
                        local-floci-compose)     REQUIRED="${REQUIRED} aws" ;;
                        local-floci-kubernetes)  REQUIRED="${REQUIRED} aws kubectl helm" ;;
                        aws)                     REQUIRED="${REQUIRED} aws kubectl helm" ;;
                        azure)                   REQUIRED="${REQUIRED} az kubectl helm" ;;
                        gcp)                     REQUIRED="${REQUIRED} gcloud kubectl helm" ;;
                    esac

                    MISSING=""
                    for tool in $REQUIRED; do
                        if ! command -v "$tool" >/dev/null 2>&1; then
                            MISSING="${MISSING} ${tool}"
                        fi
                    done
                    if [ -n "$MISSING" ]; then
                        echo "ERROR: Missing required tools for ${DEPLOY_PLATFORM}:${MISSING}"
                        exit 1
                    fi
                    echo "INFO: All required tools verified: ${REQUIRED}"
                '''
            }
        }

        stage('4. Gitleaks Secret Detection') {
            steps {
                sh '''
                    set -euo pipefail
                    if command -v gitleaks >/dev/null 2>&1; then
                        gitleaks detect \
                            --source . \
                            --config .gitleaks.toml \
                            --no-banner \
                            --redact \
                            --report-format sarif \
                            --report-path "${REPORTS_DIR}/gitleaks-report.sarif"
                    else
                        echo "WARN: gitleaks not installed; install gitleaks to enforce secret scanning."
                    fi
                '''
            }
        }

        stage('5. Maven Build') {
            when { expression { env.BUILD_BACKEND == 'true' } }
            steps {
                sh 'mvn -B clean package -DskipTests -DskipITs'
            }
        }

        stage('6. Backend Unit Tests') {
            when { expression { env.BUILD_BACKEND == 'true' } }
            steps {
                sh 'mvn -B test'
            }
        }

        stage('7. Backend Integration Tests') {
            when { expression { env.BUILD_BACKEND == 'true' } }
            steps {
                sh 'mvn -B verify -DskipUnitTests=true'
            }
        }

        stage('8. Frontend Dependency Installation') {
            when { expression { env.BUILD_FRONTEND == 'true' } }
            steps {
                dir('frontend') {
                    sh 'npm ci'
                }
            }
        }

        stage('9. Frontend Build') {
            when { expression { env.BUILD_FRONTEND == 'true' } }
            steps {
                dir('frontend') {
                    sh 'npm run build'
                }
            }
        }

        stage('10. SonarQube Code Quality Analysis') {
            when {
                allOf {
                    expression { params.RUN_SONARQUBE }
                    expression { env.BUILD_BACKEND == 'true' }
                }
            }
            steps {
                withSonarQubeEnv("${env.SONAR_SERVER_NAME}") {
                    sh 'mvn -B sonar:sonar -Dsonar.projectKey=aws-end-to-end-cicd-pipeline'
                }
                timeout(time: 10, unit: 'MINUTES') {
                    waitForQualityGate abortPipeline: true
                }
            }
        }

        stage('11. Trivy Filesystem Security Scan') {
            steps {
                sh '''
                    set -euo pipefail
                    if command -v semgrep >/dev/null 2>&1; then
                        echo "=== Running Semgrep SAST scan ==="
                        semgrep --config auto --severity ERROR --json --output "${REPORTS_DIR}/semgrep-report.json" . || true
                    else
                        echo "INFO: semgrep not installed; skipping SAST scan."
                    fi
                    trivy fs \
                        --offline-scan \
                        --scanners vuln,misconfig \
                        --severity "${TRIVY_SEVERITY}" \
                        --ignore-unfixed \
                        --skip-version-check \
                        --ignorefile .trivyignore \
                        --format table \
                        --output "${REPORTS_DIR}/trivy-fs-report.txt" \
                        .
                    cat "${REPORTS_DIR}/trivy-fs-report.txt"
                '''
            }
        }

        stage('12. Docker Image Build') {
            steps {
                sh '''
                    set -euo pipefail
                    if [ "${BUILD_BACKEND}" = "true" ]; then
                        docker build --pull -t "${LOCAL_PRODUCT_IMAGE}" -f services/product-service/Dockerfile .
                        docker build --pull -t "${LOCAL_ORDER_IMAGE}"   -f services/order-service/Dockerfile .
                    fi
                    if [ "${BUILD_FRONTEND}" = "true" ]; then
                        docker build --pull -t "${LOCAL_FRONTEND_IMAGE}" -f frontend/Dockerfile frontend
                    fi
                '''
            }
        }

        stage('13. Trivy Docker Image Scan') {
            steps {
                sh '''
                    set -euo pipefail
                    if [ "${BUILD_BACKEND}" = "true" ]; then
                        trivy image --severity "${TRIVY_SEVERITY}" --ignore-unfixed --exit-code 1 --skip-version-check --ignorefile .trivyignore \
                            --format table --output "${REPORTS_DIR}/trivy-product-image.txt" "${LOCAL_PRODUCT_IMAGE}"
                        trivy image --severity "${TRIVY_SEVERITY}" --ignore-unfixed --exit-code 1 --skip-version-check --ignorefile .trivyignore \
                            --format table --output "${REPORTS_DIR}/trivy-order-image.txt" "${LOCAL_ORDER_IMAGE}"
                    fi
                    if [ "${BUILD_FRONTEND}" = "true" ]; then
                        trivy image --severity "${TRIVY_SEVERITY}" --ignore-unfixed --exit-code 1 --skip-version-check --ignorefile .trivyignore \
                            --format table --output "${REPORTS_DIR}/trivy-frontend-image.txt" "${LOCAL_FRONTEND_IMAGE}"
                    fi
                '''
            }
        }

        stage('14. Publish Test Reports') {
            when { expression { env.BUILD_BACKEND == 'true' } }
            steps {
                junit allowEmptyResults: true, testResults: 'services/*/target/surefire-reports/*.xml,services/*/target/failsafe-reports/*.xml'
            }
        }

        stage('15. Publish Security Reports') {
            steps {
                archiveArtifacts artifacts: 'reports/**/*', allowEmptyArchive: true
            }
        }

        stage('Production Manual Approval Gate') {
            when {
                expression { params.ENVIRONMENT == 'production' }
            }
            steps {
                timeout(time: 30, unit: 'MINUTES') {
                    input message: "Approve PRODUCTION deployment to ${params.DEPLOY_PLATFORM} (${env.EFFECTIVE_TAG})?",
                          ok: 'Approve & Deploy'
                }
            }
        }

        // -------------------- PLATFORM-SPECIFIC DEPLOYMENT --------------------
        stage('16A. Deploy — Local Floci Compose') {
            when { expression { params.DEPLOY_PLATFORM == 'local-floci-compose' } }
            steps {
                sh '''
                    set -euo pipefail
                    export AWS_ENDPOINT_URL="${FLOCI_ENDPOINT_URL}"
                    export AWS_DEFAULT_REGION="us-east-1"
                    export AWS_ACCESS_KEY_ID="test"
                    export AWS_SECRET_ACCESS_KEY="test"
                    FLOCI_HOST=$(echo "${FLOCI_ENDPOINT_URL}" | sed -E 's|^https?://||')
                    ECR_REGISTRY="000000000000.dkr.ecr.us-east-1.${FLOCI_HOST}"

                    for repo in "${PRODUCT_REPO}" "${ORDER_REPO}" "${FRONTEND_REPO}"; do
                        aws ecr create-repository --repository-name "$repo" 2>/dev/null || echo "Repo $repo already exists"
                    done

                    aws ecr get-login-password --region "${AWS_DEFAULT_REGION}" \
                        | docker login --username AWS --password-stdin "${ECR_REGISTRY}"

                    if [ "${BUILD_BACKEND}" = "true" ]; then
                        docker tag "${LOCAL_PRODUCT_IMAGE}" "${ECR_REGISTRY}/${PRODUCT_REPO}:${EFFECTIVE_TAG}"
                        docker tag "${LOCAL_PRODUCT_IMAGE}" "${PRODUCT_REPO}:local"
                        docker tag "${LOCAL_ORDER_IMAGE}"   "${ECR_REGISTRY}/${ORDER_REPO}:${EFFECTIVE_TAG}"
                        docker tag "${LOCAL_ORDER_IMAGE}"   "${ORDER_REPO}:local"
                        docker push "${ECR_REGISTRY}/${PRODUCT_REPO}:${EFFECTIVE_TAG}"
                        docker push "${ECR_REGISTRY}/${ORDER_REPO}:${EFFECTIVE_TAG}"
                    fi
                    if [ "${BUILD_FRONTEND}" = "true" ]; then
                        docker tag "${LOCAL_FRONTEND_IMAGE}" "${ECR_REGISTRY}/${FRONTEND_REPO}:${EFFECTIVE_TAG}"
                        docker tag "${LOCAL_FRONTEND_IMAGE}" "${FRONTEND_REPO}:local"
                        docker push "${ECR_REGISTRY}/${FRONTEND_REPO}:${EFFECTIVE_TAG}"
                    fi

                    IMAGE_TAG=local docker compose up -d
                    docker logout "${ECR_REGISTRY}" || true
                '''
            }
        }

        stage('16B. Deploy — Local Floci Kubernetes') {
            when { expression { params.DEPLOY_PLATFORM == 'local-floci-kubernetes' } }
            steps {
                sh '''
                    set -euo pipefail
                    export AWS_ENDPOINT_URL="${FLOCI_ENDPOINT_URL}"
                    export AWS_DEFAULT_REGION="us-east-1"
                    export AWS_ACCESS_KEY_ID="test"
                    export AWS_SECRET_ACCESS_KEY="test"

                    for repo in "${PRODUCT_REPO}" "${ORDER_REPO}" "${FRONTEND_REPO}"; do
                        aws ecr create-repository --repository-name "$repo" 2>/dev/null || true
                    done

                    if command -v kind >/dev/null 2>&1 && kind get clusters | grep -q '^order-platform$'; then
                        [ "${BUILD_BACKEND}" = "true" ] && kind load docker-image "${LOCAL_PRODUCT_IMAGE}" "${LOCAL_ORDER_IMAGE}" --name order-platform
                        [ "${BUILD_FRONTEND}" = "true" ] && kind load docker-image "${LOCAL_FRONTEND_IMAGE}" --name order-platform
                    fi

                    ./scripts/deploy.sh \
                        --env local \
                        --namespace "${K8S_NAMESPACE}" \
                        --release "${HELM_RELEASE}" \
                        --tag "${EFFECTIVE_TAG}"
                '''
            }
        }

        stage('16C. Deploy — AWS (ECR + EKS)') {
            when { expression { params.DEPLOY_PLATFORM == 'aws' } }
            steps {
                // Uses IAM Instance Profile / IRSA attached to agent (or configure 'aws-credentials').
                sh '''
                    set -euo pipefail
                    AWS_ACCOUNT_ID=$(aws sts get-caller-identity --query Account --output text)
                    ECR_REGISTRY="${AWS_ECR_REGISTRY:-${AWS_ACCOUNT_ID}.dkr.ecr.${AWS_REGION}.amazonaws.com}"

                    for repo in "${PRODUCT_REPO}" "${ORDER_REPO}" "${FRONTEND_REPO}"; do
                        aws ecr describe-repositories --repository-names "$repo" --region "${AWS_REGION}" >/dev/null 2>&1 \
                            || aws ecr create-repository --repository-name "$repo" --region "${AWS_REGION}"
                    done

                    aws ecr get-login-password --region "${AWS_REGION}" \
                        | docker login --username AWS --password-stdin "${ECR_REGISTRY}"

                    if [ "${BUILD_BACKEND}" = "true" ]; then
                        docker tag "${LOCAL_PRODUCT_IMAGE}" "${ECR_REGISTRY}/${PRODUCT_REPO}:${EFFECTIVE_TAG}"
                        docker tag "${LOCAL_ORDER_IMAGE}"   "${ECR_REGISTRY}/${ORDER_REPO}:${EFFECTIVE_TAG}"
                        docker push "${ECR_REGISTRY}/${PRODUCT_REPO}:${EFFECTIVE_TAG}"
                        docker push "${ECR_REGISTRY}/${ORDER_REPO}:${EFFECTIVE_TAG}"
                    fi
                    if [ "${BUILD_FRONTEND}" = "true" ]; then
                        docker tag "${LOCAL_FRONTEND_IMAGE}" "${ECR_REGISTRY}/${FRONTEND_REPO}:${EFFECTIVE_TAG}"
                        docker push "${ECR_REGISTRY}/${FRONTEND_REPO}:${EFFECTIVE_TAG}"
                    fi

                    aws eks update-kubeconfig --region "${AWS_REGION}" --name "${EKS_CLUSTER_NAME}"
                    ./scripts/deploy.sh \
                        --env aws \
                        --namespace "${K8S_NAMESPACE}" \
                        --release "${HELM_RELEASE}" \
                        --tag "${EFFECTIVE_TAG}" \
                        --registry "${ECR_REGISTRY}"
                '''
            }
        }

        stage('16D. Deploy — Azure (ACR + AKS)') {
            when { expression { params.DEPLOY_PLATFORM == 'azure' } }
            steps {
                sh '''
                    set -euo pipefail
                    test -n "${AZURE_ACR_NAME}" || { echo "ERROR: AZURE_ACR_NAME parameter is required for Azure"; exit 1; }
                    test -n "${AZURE_SUBSCRIPTION_ID}" && az account set --subscription "${AZURE_SUBSCRIPTION_ID}"

                    ACR_REGISTRY="${AZURE_ACR_NAME}.azurecr.io"
                    az acr login --name "${AZURE_ACR_NAME}"

                    if [ "${BUILD_BACKEND}" = "true" ]; then
                        docker tag "${LOCAL_PRODUCT_IMAGE}" "${ACR_REGISTRY}/${PRODUCT_REPO}:${EFFECTIVE_TAG}"
                        docker tag "${LOCAL_ORDER_IMAGE}"   "${ACR_REGISTRY}/${ORDER_REPO}:${EFFECTIVE_TAG}"
                        docker push "${ACR_REGISTRY}/${PRODUCT_REPO}:${EFFECTIVE_TAG}"
                        docker push "${ACR_REGISTRY}/${ORDER_REPO}:${EFFECTIVE_TAG}"
                    fi
                    if [ "${BUILD_FRONTEND}" = "true" ]; then
                        docker tag "${LOCAL_FRONTEND_IMAGE}" "${ACR_REGISTRY}/${FRONTEND_REPO}:${EFFECTIVE_TAG}"
                        docker push "${ACR_REGISTRY}/${FRONTEND_REPO}:${EFFECTIVE_TAG}"
                    fi

                    az aks get-credentials --resource-group "${AZURE_RESOURCE_GROUP}" --name "${AKS_CLUSTER_NAME}" --overwrite-existing
                    ./scripts/deploy.sh \
                        --env aws \
                        --namespace "${K8S_NAMESPACE}" \
                        --release "${HELM_RELEASE}" \
                        --tag "${EFFECTIVE_TAG}" \
                        --registry "${ACR_REGISTRY}"
                '''
            }
        }

        stage('16E. Deploy — GCP (Artifact Registry + GKE)') {
            when { expression { params.DEPLOY_PLATFORM == 'gcp' } }
            steps {
                sh '''
                    set -euo pipefail
                    test -n "${GCP_PROJECT_ID}" || { echo "ERROR: GCP_PROJECT_ID parameter is required for GCP"; exit 1; }
                    gcloud config set project "${GCP_PROJECT_ID}"

                    GAR_REGISTRY="${GCP_REGION}-docker.pkg.dev/${GCP_PROJECT_ID}/${GCP_ARTIFACT_REPOSITORY}"
                    gcloud auth configure-docker "${GCP_REGION}-docker.pkg.dev" --quiet

                    if [ "${BUILD_BACKEND}" = "true" ]; then
                        docker tag "${LOCAL_PRODUCT_IMAGE}" "${GAR_REGISTRY}/${PRODUCT_REPO}:${EFFECTIVE_TAG}"
                        docker tag "${LOCAL_ORDER_IMAGE}"   "${GAR_REGISTRY}/${ORDER_REPO}:${EFFECTIVE_TAG}"
                        docker push "${GAR_REGISTRY}/${PRODUCT_REPO}:${EFFECTIVE_TAG}"
                        docker push "${GAR_REGISTRY}/${ORDER_REPO}:${EFFECTIVE_TAG}"
                    fi
                    if [ "${BUILD_FRONTEND}" = "true" ]; then
                        docker tag "${LOCAL_FRONTEND_IMAGE}" "${GAR_REGISTRY}/${FRONTEND_REPO}:${EFFECTIVE_TAG}"
                        docker push "${GAR_REGISTRY}/${FRONTEND_REPO}:${EFFECTIVE_TAG}"
                    fi

                    gcloud container clusters get-credentials "${GKE_CLUSTER_NAME}" --region "${GCP_REGION}" --project "${GCP_PROJECT_ID}"
                    ./scripts/deploy.sh \
                        --env aws \
                        --namespace "${K8S_NAMESPACE}" \
                        --release "${HELM_RELEASE}" \
                        --tag "${EFFECTIVE_TAG}" \
                        --registry "${GAR_REGISTRY}"
                '''
            }
        }

        stage('17. Verify Application Health') {
            steps {
                script {
                    if (params.DEPLOY_PLATFORM == 'local-floci-compose') {
                        sh '''
                            set -euo pipefail
                            sleep 10
                            curl -fsS http://localhost:3000/healthz
                            curl -fsS http://localhost:8081/actuator/health/readiness
                            curl -fsS http://localhost:8082/actuator/health/readiness
                            echo "INFO: Local Floci Compose verification PASSED."
                        '''
                    } else {
                        sh './scripts/verify.sh --namespace "${K8S_NAMESPACE}" --release "${HELM_RELEASE}"'
                    }
                }
            }
        }

        stage('18. Archive Build Artifacts') {
            steps {
                archiveArtifacts artifacts: 'services/*/target/site/jacoco/**/*,frontend/dist/**/*,reports/**/*', allowEmptyArchive: true
            }
        }
    }

    post {
        always {
            sh '''
                rm -f "${REPORTS_DIR}/ecr_registry.txt" >/dev/null 2>&1 || true
                docker image prune -f >/dev/null 2>&1 || true
            '''
        }
        failure {
            echo "Pipeline FAILED for platform=${params.DEPLOY_PLATFORM}, tag=${env.EFFECTIVE_TAG ?: 'unknown'}."
            script {
                if (params.DEPLOY_PLATFORM != 'local-floci-compose' && env.EFFECTIVE_TAG) {
                    sh '''
                        if command -v helm >/dev/null 2>&1 && helm status "${HELM_RELEASE}" -n "${K8S_NAMESPACE}" >/dev/null 2>&1; then
                            echo "INFO: Triggering safe Helm rollback..."
                            ./scripts/rollback.sh --namespace "${K8S_NAMESPACE}" --release "${HELM_RELEASE}" || true
                        fi
                    '''
                }
            }
        }
        success {
            echo "Pipeline SUCCEEDED for platform=${params.DEPLOY_PLATFORM}, env=${params.ENVIRONMENT}, tag=${env.EFFECTIVE_TAG}."
        }
    }
}
