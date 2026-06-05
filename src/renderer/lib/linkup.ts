import axios from "axios"

const BASE_URL = 'https://api-COUNTRY_CODE.libreview.io/llu'

const getBaseUrl = (countryCode: string): string => {
  return BASE_URL.replace('COUNTRY_CODE', countryCode)
}

// Use Web Crypto API (available in browser/renderer) instead of Node's 'crypto'
async function generateAccountId(userId: string): Promise<string> {
  const encoder = new TextEncoder()
  const data = encoder.encode(userId)
  const hashBuffer = await window.crypto.subtle.digest('SHA-256', data)
  const hashArray = Array.from(new Uint8Array(hashBuffer))
  return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('')
}

type LoginAttemptRequest = {
  country: string
  username: string
  password: string
}

type GetGeneralRequest = {
  token: string
  country: string
  accountId: string
}

const BASE_HEADERS = {
  "product": "llu.android",
  "version": "4.16.0",
  "Pragma": "no-cache",
  "Cache-Control": "no-cache",
  "Accept-Encoding": "gzip",
  "Connection": "keep-alive",
}

export async function getAuthToken(request: LoginAttemptRequest): Promise<{ token: string; accountId: string } | null> {
  try {
    const response = await axios({
      method: 'post',
      baseURL: getBaseUrl(request.country),
      url: '/auth/login',
      data: {
        email: request.username,
        password: request.password,
      },
      headers: BASE_HEADERS
    })

    const data = response.data?.data

    if (data?.redirect) {
      console.log("API redirected to region:", data.region)
      return null
    }

    const token = data?.authTicket?.token
    const userId = data?.user?.id

    if (!token || !userId) {
      console.log("Login response missing token or userId")
      return null
    }

    const accountId = await generateAccountId(userId)
    return { token, accountId }

  } catch (error) {
    console.log("Unable to get the token: ", error)
  }

  return null
}

export async function getCGMData(request: GetGeneralRequest): Promise<any | null> {
  try {
    const baseURL = getBaseUrl(request.country)
    const headers = {
      ...BASE_HEADERS,
      "Authorization": `Bearer ${request.token}`,
      "Account-Id": request.accountId,
    }

    const connResponse = await axios({
      method: 'get',
      baseURL,
      headers,
      url: '/connections',
    })

    const patientId = connResponse.data?.data[0]?.patientId

    if (!patientId) {
      console.log("Unable to get the patient id")
      return null
    }

    const graphResponse = await axios({
      method: 'get',
      baseURL,
      headers,
      url: `/connections/${patientId}/graph`,
    })

    return graphResponse?.data?.data?.connection ?? null

  } catch (error) {
    console.log("Unable to get CGM data: ", error)
  }

  return null
}

export async function getConnection(request: GetGeneralRequest): Promise<any | null> {
  try {
    const baseURL = getBaseUrl(request.country)
    const headers = {
      ...BASE_HEADERS,
      "Authorization": `Bearer ${request.token}`,
      "Account-Id": request.accountId,
    }

    const response = await axios({
      method: 'get',
      baseURL,
      headers,
      url: '/connections',
    })

    return response?.data?.data[0] ?? null
  } catch (error) {
    console.log("Unable to get connection: ", error)
  }

  return null
}