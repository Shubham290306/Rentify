# Rentify

Rentify is a Spring Boot 3.3.5 backend with a React (Vite) frontend.

## Backend

1. Start MySQL and create a database named `rentify`.
2. Open `src/main/resources/application-local.properties`.
3. Replace the `CHANGE_ME_*` values with your local database password, Gmail address and app password, JWT secret, and Razorpay test credentials.
4. Use a JWT secret of at least 32 bytes.
5. Run `RentifyApplication` from Spring Tool Suite, or run:

   ```bash
   mvn spring-boot:run
   ```

The local configuration is loaded automatically. It is ignored by Git.

Verify startup in the STS Console: the log should end with `Started RentifyApplication` and should not contain MySQL error `1045`.

## Frontend

```bash
cd frontendR
npm install
npm run dev
```
