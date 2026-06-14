export type GatingType = "section" | "page" | "global"

export interface GatingRule {
  id: string
  siteId: string
  layerId: string
  layerName: string
  pageId: string
  pageName: string
  productId: string
  productName: string
  redirectUrl: string
  gatingType: GatingType
  isActive: boolean
  createdAt: string
}

export interface SelectedLayer {
  id: string
  name: string
  pageId: string
  pageName: string
  type: string
}

export interface ProductVerification {
  isValid: boolean
  productName?: string
  creatorUsername?: string
  error?: string
}
