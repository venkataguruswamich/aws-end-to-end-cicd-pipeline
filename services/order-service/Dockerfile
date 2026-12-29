# syntax=docker/dockerfile:1.7

FROM maven:3.9.9-eclipse-temurin-21-alpine AS builder
WORKDIR /build

COPY pom.xml /build/pom.xml
COPY services/product-service/pom.xml /build/services/product-service/pom.xml
COPY services/order-service/pom.xml /build/services/order-service/pom.xml

RUN mvn -B -pl services/order-service dependency:go-offline

COPY services/order-service/src /build/services/order-service/src
RUN mvn -B -pl services/order-service package -DskipTests

FROM eclipse-temurin:21-jre-alpine AS runtime
RUN apk upgrade --no-cache \
    && apk add --no-cache curl \
    && addgroup -S appgroup -g 10001 \
    && adduser -S appuser -u 10001 -G appgroup

WORKDIR /app
COPY --from=builder --chown=appuser:appgroup /build/services/order-service/target/order-service.jar /app/app.jar

USER 10001:10001

ENV SERVER_PORT=8082 \
    JAVA_OPTS="-XX:MaxRAMPercentage=75.0 -XX:+UseContainerSupport -Djava.security.egd=file:/dev/./urandom"

EXPOSE 8082

HEALTHCHECK --interval=30s --timeout=5s --start-period=30s --retries=3 \
    CMD curl -fsS http://127.0.0.1:8082/actuator/health/readiness || exit 1

ENTRYPOINT ["sh", "-c", "exec java $JAVA_OPTS -jar /app/app.jar"]
