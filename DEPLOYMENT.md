# Deploying the Memory API

Choose your preferred deployment platform:

## Option 1: Vercel (Recommended)

1. Install Vercel CLI:
   ```bash
   npm i -g vercel
   ```

2. Create `vercel.json`:
   ```json
   {
     "version": 2,
     "builds": [
       { "src": "src/index.js", "use": "@vercel/node" }
     ],
     "routes": [
       { "src": "/(.*)", "dest": "src/index.js" }
     ]
   }
   ```

3. Deploy:
   ```bash
   vercel
   ```

4. Add environment variables in Vercel dashboard:
   - `SUPABASE_URL`
   - `SUPABASE_SERVICE_KEY`
   - `DB_TYPE=supabase`

## Option 2: Railway

1. Create account at [railway.app](https://railway.app)
2. Click **New Project** → **Deploy from GitHub**
3. Connect your repo
4. Add environment variables
5. Deploy!

## Option 3: Render

1. Create account at [render.com](https://render.com)
2. New → **Web Service**
3. Connect GitHub repo
4. Build Command: `npm install`
5. Start Command: `npm start`
6. Add environment variables

## Option 4: Docker (Self-hosted)

1. Create `Dockerfile`:
   ```dockerfile
   FROM node:18-alpine
   WORKDIR /app
   COPY package*.json ./
   RUN npm install --production
   COPY . .
   EXPOSE 3000
   CMD ["npm", "start"]
   ```

2. Build and run:
   ```bash
   docker build -t memory-api .
   docker run -p 3000:3000 --env-file .env memory-api
   ```

## Environment Variables

All platforms need these environment variables:

| Variable | Description |
|----------|-------------|
| `DB_TYPE` | `supabase` (or `postgres`, `mongodb`) |
| `SUPABASE_URL` | Your Supabase project URL |
| `SUPABASE_SERVICE_KEY` | Supabase service role key |
| `PORT` | Port number (default: 3000) |

## CORS Configuration

For production, update `src/index.js`:

```javascript
app.use(cors({
  origin: [
    'https://chat.openai.com',
    'https://your-domain.com'
  ],
  methods: ['GET', 'POST', 'PUT', 'DELETE']
}));
```

## SSL/HTTPS

All deployment platforms above provide free SSL certificates automatically.
