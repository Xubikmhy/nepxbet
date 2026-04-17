#!/bin/bash
export DATABASE_URL="postgresql://neondb_owner:npg_oy4et5DLNSMu@ep-wild-waterfall-a1gzcw6t-pooler.ap-southeast-1.aws.neon.tech/neondb?sslmode=require"
export JWT_SECRET="nepxbet-dev-secret-key-2024-super-secure-jwt-token"
exec npx next dev -p 3000
