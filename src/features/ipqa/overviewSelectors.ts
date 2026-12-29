import type { IpqaMediaPresentation } from './mediaStatus'
import type { IpqaNodeOverview } from './types'
import { resolveMediaRegion, resolveMediaStatus } from './mediaStatus'

export type IpqaProtocolVersion = 'v4' | 'v6'
export type IpqaOverviewServiceKind = 'media' | 'ai'

export interface IpqaOverviewServiceResult extends IpqaMediaPresentation {
  region?: string
  available: boolean
}

export function findProtocolOverviewService(
  node: IpqaNodeOverview,
  ipVersion: IpqaProtocolVersion,
  serviceKeys: readonly string[],
  kind: IpqaOverviewServiceKind,
): IpqaOverviewServiceResult {
  const hasVersion = ipVersion === 'v4' ? node.has_ipv4 : node.has_ipv6
  if (!hasVersion)
    return { ...resolveMediaStatus(), available: false }

  const protocol = ipVersion === 'v4' ? node.v4 : node.v6
  const pool = protocol?.[kind]
  if (!pool)
    return { ...resolveMediaStatus(), available: false }

  const entries = Object.entries(pool)
  const normalizeKey = (key: string) => key.toLowerCase().replace(/[\s_-]+/g, '')
  const targets = serviceKeys.map(normalizeKey).filter(Boolean)

  for (const target of targets) {
    for (const [key, value] of entries) {
      if (normalizeKey(key) === target) {
        return {
          ...resolveMediaStatus(value),
          region: resolveMediaRegion(value, key),
          available: true,
        }
      }
    }
  }

  for (const target of targets) {
    for (const [key, value] of entries) {
      if (normalizeKey(key).includes(target)) {
        return {
          ...resolveMediaStatus(value),
          region: resolveMediaRegion(value, key),
          available: true,
        }
      }
    }
  }

  return { ...resolveMediaStatus(), available: false }
}
