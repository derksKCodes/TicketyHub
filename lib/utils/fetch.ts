// Utility functions for API calls with proper error handling

export async function fetchJSON<T = any>(url: string, options?: RequestInit): Promise<T> {
  const response = await fetch(url, options)

  // Check if response is ok
  if (!response.ok) {
    // Try to parse error as JSON
    let errorMessage = `HTTP error! status: ${response.status}`
    try {
      const errorData = await response.json()
      errorMessage = errorData.error || errorData.message || errorMessage
    } catch {
      // If JSON parsing fails, try to get text
      try {
        const errorText = await response.text()
        if (errorText) {
          errorMessage = errorText
        }
      } catch {
        // Use default error message
      }
    }
    throw new Error(errorMessage)
  }

  // Parse JSON response
  try {
    return await response.json()
  } catch (error) {
    throw new Error("Failed to parse response as JSON")
  }
}

// SWR fetcher with error handling
export const swrFetcher = async (url: string) => {
  return fetchJSON(url)
}
