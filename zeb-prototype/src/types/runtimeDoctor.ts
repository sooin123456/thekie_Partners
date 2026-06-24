export type RuntimeDoctorCheck = {
  name: string
  ok: boolean
  detail: string
}

export type RuntimeDoctorReport = {
  ok: boolean
  mode: string
  checks: RuntimeDoctorCheck[]
}
