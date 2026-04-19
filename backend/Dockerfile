FROM php:8.3-fpm-alpine

# Install system dependencies
RUN apk add --no-cache \
    nginx \
    libpng-dev \
    libjpeg-turbo-dev \
    freetype-dev \
    libzip-dev \
    zip \
    unzip \
    git \
    curl \
    oniguruma-dev \
    libxml2-dev

# Install PHP extensions
RUN docker-php-ext-configure gd --with-freetype --with-jpeg \
    && docker-php-ext-install pdo_mysql mbstring exif pcntl bcmath gd zip

# Set working directory
WORKDIR /var/www

# Copy custom PHP configuration
COPY php.ini /usr/local/etc/php/conf.d/custom.ini

# Copy existing application directory contents
COPY . /var/www

# Copy nginx configuration
COPY docker-nginx.conf /etc/nginx/http.d/default.conf

# Install composer
COPY --from=composer:latest /usr/bin/composer /usr/bin/composer

# Install composer dependencies
RUN composer install --no-interaction --no-dev --optimize-autoloader

# Set permissions
RUN chown -R www-data:www-data /var/www/storage /var/www/bootstrap/cache

# Create log directory and set permissions for nginx
RUN mkdir -p /run/nginx

# Expose port 80
EXPOSE 80

# Script to start both php-fpm and nginx
RUN echo "#!/bin/sh" > /usr/local/bin/start.sh && \
    echo "php artisan storage:link --force" >> /usr/local/bin/start.sh && \
    echo "php-fpm -D" >> /usr/local/bin/start.sh && \
    echo "nginx -g 'daemon off;'" >> /usr/local/bin/start.sh && \
    chmod +x /usr/local/bin/start.sh

CMD ["/usr/local/bin/start.sh"]
