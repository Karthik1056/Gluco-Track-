SELECT 'CREATE DATABASE glucotrack_test'
WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = 'glucotrack_test')\gexec
