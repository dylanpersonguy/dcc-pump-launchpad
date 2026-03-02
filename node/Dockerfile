FROM --platform=linux/amd64 eclipse-temurin:11-jre

WORKDIR /opt/dcc

COPY decentralchain-all-1.3.5.jar /opt/dcc/node.jar
COPY local-devnet.conf /opt/dcc/node.conf

EXPOSE 6869 6868

VOLUME /opt/dcc/data

ENTRYPOINT ["java", "-Xmx2g", "-jar", "/opt/dcc/node.jar", "/opt/dcc/node.conf"]
