'use client'

import { useState } from 'react'

type Provider = 'openrouter' | 'pollinations'

const POLLINATIONS_MODELS = [
  { id: 'openai/gpt-6.1-terra', label: 'GPT-6.1 Terra (Mais recente)' },
  { id: 'openai/gpt-5.6-sol', label: 'GPT-5.6 Sol (Código)' },
  { id: 'openai/gpt-5.6-terra', label: 'GPT-5.6 Terra (Custo-benefício)' },
  { id: 'meta/llama-3.3-70b-instruct', label: 'Llama 3.3 70B' },
  { id: 'stealth/glyph-cluster', label: 'Glyph Cluster (Experimental)' },
] as const

export default function OpenRouterChat() {
  const [provider, setProvider] = useState<Provider>('openrouter')
  const [pollinationsModel, setPollinationsModel] = useState<string>(
    POLLINATIONS_MODELS[0].id
  )
  const [messages, setMessages] = useState<Array<{
    role: 'user' | 'assistant'
    content: string
  }>>([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)

  const sendMessage = async () => {
    if (!input.trim()) return

    const userMessage = { role: 'user' as const, content: input }
    const updatedMessages = [...messages, userMessage]
    setMessages(updatedMessages)
    setInput('')
    setLoading(true)

    const endpoint =
      provider === 'pollinations' ? '/api/chat-pollinations' : '/api/chat'
    const payload =
      provider === 'pollinations'
        ? { messages: updatedMessages, model: pollinationsModel }
        : { messages: updatedMessages }

    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })

      const data = await response.json()
      const content = !response.ok
        ? `Erro (${response.status}): ${data.error || 'Falha na requisição'}`
        : data.choices?.[0]?.message?.content || 'Sem resposta'

      const assistantMessage = {
        role: 'assistant' as const,
        content,
      }

      setMessages([...updatedMessages, assistantMessage])
    } catch (error) {
      console.error('Erro:', error)
      setMessages([
        ...updatedMessages,
        { role: 'assistant', content: `Erro de conexão com ${endpoint}.` },
      ])
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="flex min-h-screen flex-col items-center p-8">
      <h1 className="text-2xl font-bold mb-4">
        Chat com Modelo Gratuito
      </h1>

      <div className="w-full max-w-2xl mb-6 flex flex-wrap items-center gap-3">
        <select
          value={provider}
          onChange={(e) => setProvider(e.target.value as Provider)}
          className="p-2 border rounded-lg text-sm"
        >
          <option value="openrouter">OpenRouter (/api/chat)</option>
          <option value="pollinations">Pollinations (/api/chat-pollinations)</option>
        </select>

        {provider === 'pollinations' && (
          <select
            value={pollinationsModel}
            onChange={(e) => setPollinationsModel(e.target.value)}
            className="p-2 border rounded-lg text-sm"
          >
            {POLLINATIONS_MODELS.map((m) => (
              <option key={m.id} value={m.id}>
                {m.label}
              </option>
            ))}
          </select>
        )}
      </div>

      <div className="w-full max-w-2xl space-y-4">
        {messages.map((msg, i) => (
          <div
            key={i}
            className={`p-4 rounded-lg ${msg.role === 'user'
              ? 'bg-blue-100 ml-8'
              : 'bg-gray-100 mr-8'
              }`}
          >
            <p className="font-semibold text-sm">
              {msg.role === 'user' ? 'Você' : 'IA'}:
            </p>
            <p className="whitespace-pre-wrap">{msg.content}</p>
          </div>
        ))}
      </div>

      <div className="w-full max-w-2xl mt-4 flex gap-2">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && sendMessage()}
          placeholder="Digite sua mensagem..."
          className="flex-1 p-3 border rounded-lg"
        />
        <button
          onClick={sendMessage}
          disabled={loading}
          className="bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 disabled:opacity-50"
        >
          {loading ? '...' : 'Enviar'}
        </button>
      </div>
    </main>
  )
}