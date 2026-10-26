import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import { type Messages, resources } from './messages'

declare module 'i18next' {
  interface CustomTypeOptions {
    resources: { translation: Messages }
  }
}

void i18n.use(initReactI18next).init({
  resources,
  lng: 'uz',
  fallbackLng: 'uz',
  interpolation: { escapeValue: false }, // React escapes
  returnNull: false,
})

export { i18n }
