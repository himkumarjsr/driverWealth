import axios from 'axios'

const client = axios.create({
  baseURL: '/api',
  timeout: 60000,
})

client.interceptors.response.use(
  (r) => r,
  (err) => {
    console.error('API error:', err.response?.status, err.response?.data)
    return Promise.reject(err)
  }
)

export default client
