import en from './en'

export type Copy = typeof en
export type Service = keyof Copy['services']
export const services = ['education', 'travel', 'media', 'trade'] as const satisfies readonly Service[]
export const defaultLocale = 'en'
export const translations: Record<string, Copy> = { en }
export const localePath = (code: string) => code === defaultLocale ? '/' : `/${code}/`
