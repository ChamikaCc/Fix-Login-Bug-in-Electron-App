
/* eslint import/prefer-default-export: off */
import { URL } from "url"
import path from "path"
 
export function resolveHtmlPath(htmlFileName: string) {
  if (process.env.NODE_ENV === 'development') {
    const port = process.env.PORT || 1212
    // In dev, webpack-dev-server serves from root (/), not /index.html
    const url = new URL(`http://localhost:${port}`)
    return url.href
  }
  return `file://${path.resolve(__dirname, '../renderer/', htmlFileName)}`
}