# AWS Deployment Guide (ECR, IAM & EKS)

## 1. Create Amazon ECR Repositories

```bash
export AWS_REGION=ap-south-1
aws ecr create-repository --repository-name order-platform/product-service \
  --image-scanning-configuration scanOnPush=true \
  --image-tag-mutability IMMUTABLE \
  --region "$AWS_REGION"

aws ecr create-repository --repository-name order-platform/order-service \
  --image-scanning-configuration scanOnPush=true \
  --image-tag-mutability IMMUTABLE \
  --region "$AWS_REGION"
```

## 2. Create Least-Privilege IAM Role for Jenkins

Replace `${AWS_REGION}` and `${AWS_ACCOUNT_ID}` in `iam/jenkins-ecr-eks-role-policy.json`:

```bash
export AWS_ACCOUNT_ID=$(aws sts get-caller-identity --query Account --output text)
envsubst < iam/jenkins-ecr-eks-role-policy.json > /tmp/jenkins-policy.json

aws iam create-role \
  --role-name jenkins-order-platform-role \
  --assume-role-policy-document file://iam/jenkins-trust-policy.json

aws iam put-role-policy \
  --role-name jenkins-order-platform-role \
  --policy-name order-platform-cicd-least-priv \
  --policy-document file:///tmp/jenkins-policy.json

aws iam create-instance-profile --instance-profile-name jenkins-order-platform-profile
aws iam add-role-to-instance-profile \
  --instance-profile-name jenkins-order-platform-profile \
  --role-name jenkins-order-platform-role
rm -f /tmp/jenkins-policy.json
```

Attach `jenkins-order-platform-profile` to the Jenkins EC2 instance. **Never create static IAM access keys.**

## 3. Create EKS Cluster (Lab Session Only)

```bash
eksctl create cluster \
  --name order-platform-eks \
  --region "$AWS_REGION" \
  --nodegroup-name workers \
  --node-type t3.small \
  --nodes 2 \
  --managed

# Grant Jenkins IAM role cluster deployment access (EKS Access Entries)
aws eks create-access-entry \
  --cluster-name order-platform-eks \
  --principal-arn "arn:aws:iam::${AWS_ACCOUNT_ID}:role/jenkins-order-platform-role" \
  --region "$AWS_REGION"

aws eks associate-access-policy \
  --cluster-name order-platform-eks \
  --principal-arn "arn:aws:iam::${AWS_ACCOUNT_ID}:role/jenkins-order-platform-role" \
  --policy-arn arn:aws:eks::aws:cluster-access-policy/AmazonEKSClusterAdminPolicy \
  --access-scope type=namespace,namespaces=order-platform \
  --region "$AWS_REGION"
```

## 4. Clean Up Immediately After Practice (Avoid Surprise Bills!)

```bash
helm uninstall order-platform -n order-platform || true
eksctl delete cluster --name order-platform-eks --region "$AWS_REGION"
aws ecr delete-repository --repository-name order-platform/product-service --force --region "$AWS_REGION"
aws ecr delete-repository --repository-name order-platform/order-service --force --region "$AWS_REGION"
```
