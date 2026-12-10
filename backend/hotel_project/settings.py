from pathlib import Path
import os
#from dotenv import load_dotenv

#load_dotenv()

BASE_DIR = Path(__file__).resolve().parent.parent
SECRET_KEY = "django-insecure-4p9t1s6ar+suqb38m9l97k9w41+7e$&)3=lhbao637ykcjd9sa"
DEBUG = True
ALLOWED_HOSTS = [
    "hotelreservationsystem-backend.vercel.app/"
]

INSTALLED_APPS = [
    'django.contrib.admin',         
    'django.contrib.auth',          
    'django.contrib.contenttypes',  
    'django.contrib.sessions',      
    'django.contrib.messages',      
    'django.contrib.staticfiles',   
    'reservations',        
    'rest_framework',
    'corsheaders',
]

MIDDLEWARE = [
    "corsheaders.middleware.CorsMiddleware",
    "django.contrib.sessions.middleware.SessionMiddleware",
    "django.middleware.common.CommonMiddleware",
    "django.middleware.csrf.CsrfViewMiddleware",
    'django.contrib.auth.middleware.AuthenticationMiddleware',
    'django.contrib.messages.middleware.MessageMiddleware',
    'corsheaders.middleware.CorsMiddleware',
]

CORS_ALLOWED_ORIGINS = CORS_ALLOWED_ORIGINS = [
    "https://hotelreservationsystem-backend.vercel.app",
    "http://localhost:3000",
    "http://127.0.0.1:3000",
]

ROOT_URLCONF = "hotel_project.urls"

TEMPLATES = [
    {
        "BACKEND": "django.template.backends.django.DjangoTemplates",
        "DIRS": [],
        "APP_DIRS": True,
        'OPTIONS': {
            'context_processors': [
                'django.template.context_processors.request',             
                'django.contrib.auth.context_processors.auth',        
                'django.contrib.messages.context_processors.messages',
            ],
        },
    }
]

WSGI_APPLICATION = "hotel_project.wsgi.application"

# No database: sessions are stored in a signed cookie.
DATABASES = {
    'default': {
        'ENGINE': 'django.db.backends.sqlite3',
        'NAME': BASE_DIR / 'db.sqlite3',
    }
}
SESSION_ENGINE = "django.contrib.sessions.backends.signed_cookies"

STATIC_URL = "static/"
USE_TZ = False
CORS_ALLOW_ALL_ORIGINS = True

# # Email Configuration
# EMAIL_BACKEND = 'django.core.mail.backends.smtp.EmailBackend'
# EMAIL_HOST = 'smtp.gmail.com'
# EMAIL_PORT = 587
# EMAIL_USE_TLS = True
# EMAIL_HOST_USER = os.getenv('EMAIL_HOST_USER')
# EMAIL_HOST_PASSWORD = os.getenv('EMAIL_HOST_PASSWORD')
# DEFAULT_FROM_EMAIL = os.getenv('EMAIL_HOST_USER')