import type { RuntimeDoctorReport } from '../types/runtimeDoctor'
import type { FileBucket } from './fileBucket'
import { handleAuthRoute } from './httpAuthRoutes'
import { handleContentRoute } from './httpContentRoutes'
import { handleMemoRoute } from './httpMemoRoutes'
import { handleOpportunityRoute } from './httpOpportunityRoutes'
import { handlePartnerRoute } from './httpPartnerRoutes'
import { handleZebRoute } from './httpZebRoutes'
import { handleOpsRoute } from './httpOpsRoutes'
import {
  errorStatus,
  json,
} from './httpApiSupport'
import type { EmailSender } from './productionEmailWorkflow'
import type { ProductionRuntime } from './productionTypes'

type ApiOptions = {
  fileBucket?: FileBucket
  emailSender?: EmailSender
  runtimeDoctor?: () => RuntimeDoctorReport
}

export async function handleApiRequest(runtime: ProductionRuntime, request: Request, options: ApiOptions = {}): Promise<Response> {
  try {
    const authResponse = await handleAuthRoute(runtime, request)
    if (authResponse) return authResponse

    const contentResponse = await handleContentRoute(runtime, request)
    if (contentResponse) return contentResponse

    const memoResponse = await handleMemoRoute(runtime, request)
    if (memoResponse) return memoResponse

    const opportunityResponse = await handleOpportunityRoute(runtime, request)
    if (opportunityResponse) return opportunityResponse

    const partnerResponse = await handlePartnerRoute(runtime, request)
    if (partnerResponse) return partnerResponse

    const zebResponse = await handleZebRoute(runtime, request, { fileBucket: options.fileBucket })
    if (zebResponse) return zebResponse

    const opsResponse = await handleOpsRoute(runtime, request, {
      emailSender: options.emailSender,
      runtimeDoctor: options.runtimeDoctor,
    })
    if (opsResponse) return opsResponse

    return json({ error: 'API 경로를 찾을 수 없습니다.' }, 404)
  } catch (error) {
    const message = error instanceof Error ? error.message : '처리 중 오류가 발생했습니다.'
    const status = errorStatus(message)
    return json({ error: message }, status)
  }
}
