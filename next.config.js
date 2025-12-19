/** @type {import('next').NextConfig} */
const nextConfig = {
  env: {
    NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL || 'https://crawldataapi.onrender.com',
    NEXT_PUBLIC_UPTIME_API_KEY: process.env.NEXT_PUBLIC_UPTIME_API_KEY || 'u3227950-260d38b9758b25ece7647e9f',
  },
}

module.exports = nextConfig
