FROM postgres:18.2-alpine

COPY --chmod=755 inisialisasi.sh /docker-entrypoint-initdb.d/10-inisialisasi.sh
RUN sed -i 's/\r$//' /docker-entrypoint-initdb.d/10-inisialisasi.sh
