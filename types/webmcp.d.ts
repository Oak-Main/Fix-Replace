import "react"

declare module "react" {
  interface FormHTMLAttributes<T> {
    toolname?: string
    tooldescription?: string
  }

  interface InputHTMLAttributes<T> {
    toolparamdescription?: string
  }

  interface SelectHTMLAttributes<T> {
    toolparamdescription?: string
  }
}

export interface WebMcpSubmitEvent extends Event {
  agentInvoked?: boolean
  respondWith?: (response: Promise<unknown> | unknown) => void
}
