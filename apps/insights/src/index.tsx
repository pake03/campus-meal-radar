import React from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { InsightsPanel } from './InsightsPanel.js'

class MealInsightsElement extends HTMLElement {
  static observedAttributes = ['canteen-id', 'api-base']
  private root: Root | null = null

  connectedCallback() {
    if (!this.root) this.root = createRoot(this)
    this.renderPanel()
  }

  attributeChangedCallback() {
    this.renderPanel()
  }

  disconnectedCallback() {
    this.root?.unmount()
    this.root = null
  }

  private renderPanel() {
    if (!this.isConnected || !this.root) return
    this.root.render(React.createElement(InsightsPanel, {
      canteenId: this.getAttribute('canteen-id') ?? '',
      apiBase: this.getAttribute('api-base') ?? '/api',
    }))
  }
}

export function registerInsightsElement() {
  if (!customElements.get('meal-insights')) customElements.define('meal-insights', MealInsightsElement)
}

export { InsightsPanel }
