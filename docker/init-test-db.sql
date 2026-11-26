-- Runs once, the first time the Postgres container starts with an empty volume.
-- Creates a separate database for automated tests, so tests never wipe your dev data.
CREATE DATABASE flatfit_test OWNER flatfit;
