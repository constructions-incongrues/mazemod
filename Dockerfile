FROM php:5.6-apache

RUN printf 'deb http://archive.debian.org/debian stretch main\ndeb http://archive.debian.org/debian-security stretch/updates main\n' > /etc/apt/sources.list \
    && apt-get -o Acquire::Check-Valid-Until=false update \
    && apt-get install -y --no-install-recommends --allow-unauthenticated libzip-dev default-libmysqlclient-dev \
    && docker-php-ext-install mysql pdo_mysql mysqli zip \
    && a2enmod rewrite \
    && echo 'date.timezone = Europe/Paris' > /usr/local/etc/php/conf.d/timezone.ini \
    && echo 'display_errors = Off' > /usr/local/etc/php/conf.d/errors.ini \
    && rm -rf /var/lib/apt/lists/*

RUN { \
    echo '<Directory /var/www/html/src/web>'; \
    echo '  AllowOverride All'; \
    echo '  Require all granted'; \
    echo '</Directory>'; \
    } > /etc/apache2/conf-available/mazemod.conf \
    && a2enconf mazemod \
    && sed -ri 's!DocumentRoot /var/www/html!DocumentRoot /var/www/html/src/web!' /etc/apache2/sites-available/000-default.conf

WORKDIR /var/www/html

COPY etc/docker/entrypoint.sh /usr/local/bin/mazemod-entrypoint.sh
RUN chmod +x /usr/local/bin/mazemod-entrypoint.sh

ENTRYPOINT ["mazemod-entrypoint.sh"]
CMD ["apache2-foreground"]
