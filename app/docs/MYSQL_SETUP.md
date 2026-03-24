# MySQL Setup Guide for Rental Living OS

## Quick Start (SQLite - Default)

The project comes with SQLite pre-configured. Just run:
```bash
bun run db:push
```

## MySQL Setup (Production)

### Option 1: Local MySQL

1. **Install MySQL 8.0+**
   ```bash
   # macOS
   brew install mysql
   brew services start mysql
   
   # Ubuntu/Debian
   sudo apt install mysql-server
   sudo systemctl start mysql
   
   # Windows
   # Download from https://dev.mysql.com/downloads/mysql/
   ```

2. **Create Database**
   ```sql
   CREATE DATABASE rental_os;
   CREATE USER 'rental_user'@'localhost' IDENTIFIED BY 'your_password';
   GRANT ALL PRIVILEGES ON rental_os.* TO 'rental_user'@'localhost';
   FLUSH PRIVILEGES;
   ```

3. **Update `.env`**
   ```env
   DATABASE_URL="mysql://rental_user:your_password@localhost:3306/rental_os"
   ```

4. **Push Schema**
   ```bash
   bun run db:push
   ```

### Option 2: PlanetScale (Recommended for Production)

1. **Create PlanetScale Account**
   - Go to https://planetscale.com
   - Create a new database

2. **Get Connection String**
   ```bash
   pscale auth login
   pscale connect rental_os main --env .env
   ```

3. **Update `.env`**
   ```env
   DATABASE_URL="mysql://abc123:pscale_pw_xxx@aws.connect.psdb.cloud/rental_os?sslaccept=strict"
   ```

### Option 3: Railway

1. **Create Railway Account**
   - Go to https://railway.app
   - Add MySQL service

2. **Get Connection String**
   - Copy from Railway dashboard

3. **Update `.env`**
   ```env
   DATABASE_URL="mysql://root:password@containers-us-west-xxx.railway.app:port/railway"
   ```

## Migration from SQLite to MySQL

1. **Export SQLite Data**
   ```bash
   sqlite3 dev.db .dump > backup.sql
   ```

2. **Convert to MySQL Format**
   - Remove SQLite-specific syntax
   - Update data types

3. **Import to MySQL**
   ```bash
   mysql -u user -p rental_os < backup.sql
   ```

## Connection String Format

```
mysql://[user]:[password]@[host]:[port]/[database]?[options]
```

Options:
- `sslaccept=strict` - Required for PlanetScale
- `connection_limit=10` - Connection pooling
- `pool_timeout=30` - Connection timeout in seconds

## Performance Tips

### Indexes (Already Configured)
- `@@index([homeId])` - Fast home lookups
- `@@index([userId])` - User queries  
- `@@index([expenseDate])` - Date range queries
- `@@index([status])` - Status filters

### Connection Pooling
```env
DATABASE_URL="mysql://user:pass@host:3306/db?connection_limit=10"
```
