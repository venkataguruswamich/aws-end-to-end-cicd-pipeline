# Jenkins & SonarQube Setup Guide (Ubuntu / EC2)

## 1. Install Jenkins on Ubuntu

```bash
sudo apt update && sudo apt install -y fontconfig openjdk-21-jdk maven docker.io curl jq
sudo systemctl enable --now docker
sudo usermod -aG docker $USER

# Add Jenkins LTS repo & install
curl -fsSL https://pkg.jenkins.io/debian-stable/jenkins.io-2023.key | sudo tee /usr/share/keyrings/jenkins-keyring.asc > /dev/null
echo "deb [signed-by=/usr/share/keyrings/jenkins-keyring.asc] https://pkg.jenkins.io/debian-stable binary/" | sudo tee /etc/apt/sources.list.d/jenkins.list > /dev/null
sudo apt update && sudo apt install -y jenkins
sudo usermod -aG docker jenkins
sudo systemctl restart jenkins
```

Get the initial unlock password:
```bash
sudo cat /var/lib/jenkins/secrets/initialAdminPassword
```

## 2. Install Security & Kubernetes CLI Tools on the Jenkins Agent

- **Gitleaks:** Download Linux tarball from GitHub Releases and move to `/usr/local/bin/gitleaks`.
- **Trivy:** Install from Aqua Security apt repo (`trivy`).
- **kubectl & helm:** Install `kubectl` and `helm` v3 to `/usr/local/bin/`.
- **AWS CLI v2:** Required only when `DEPLOY_TARGET=aws-eks`.

## 3. Required Jenkins Plugins

Install via **Manage Jenkins -> Plugins**:
- Pipeline
- Git & GitHub Integration
- JUnit
- SonarQube Scanner for Jenkins
- Timestamper

## 4. Configure SonarQube Integration

1. Start SonarQube locally (`docker compose --profile quality up -d sonarqube`) or use your hosted SonarQube server.
2. In SonarQube: **Administration -> Security -> Users -> Tokens** -> generate a token.
3. In Jenkins: **Manage Jenkins -> Credentials -> Global -> Add Credentials -> Secret text** with ID `sonar-token`.
4. In Jenkins: **Manage Jenkins -> System -> SonarQube servers**:
   - Name: `SonarQube` (must match `SONAR_SERVER_NAME` in `Jenkinsfile`)
   - Server URL: `http://<sonar-host>:9000`
   - Server authentication token: select `sonar-token`
5. Configure a SonarQube Webhook pointing to `http://<jenkins-url>/sonarqube-webhook/` so `waitForQualityGate` receives the result.

## 5. Create the Pipeline Job

1. **New Item -> Pipeline** -> name it `order-platform-cicd`.
2. Under **Pipeline**, choose **Pipeline script from SCM**.
3. SCM: **Git**, Repository URL: `https://github.com/venkataguruswamich/aws-end-to-end-cicd-pipeline.git`, Branch: `*/main`, Script Path: `Jenkinsfile`.
4. Click **Build with Parameters**:
   - For local learning: `DEPLOY_TARGET=local`, `RUN_SONARQUBE=false` (first run) or `true` (after SonarQube setup).
   - For AWS EKS: `DEPLOY_TARGET=aws-eks`.
