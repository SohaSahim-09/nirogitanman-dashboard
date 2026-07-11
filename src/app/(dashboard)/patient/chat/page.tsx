'use client'

import React, { useState, useEffect, useRef } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useToast } from '@/contexts/ToastContext'
import { getChatResponse, SUGGESTED_PROMPTS, type ChatMessage } from '@/lib/ai/chat-engine'
import { Send, ArrowRight, ShieldAlert, AlertCircle, RefreshCw } from 'lucide-react'
import Link from 'next/link'
import styles from './chat.module.css'

export default function ChatbotPage() {
  const supabase = createClient()
  const { toast } = useToast()

  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [inputValue, setInputValue] = useState('')
  const [typing, setTyping] = useState(false)
  const [user, setUser] = useState<any>(null)

  const messagesEndRef = useRef<HTMLDivElement>(null)

  // Scroll to bottom
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  useEffect(() => {
    scrollToBottom()
  }, [messages, typing])

  useEffect(() => {
    supabase.auth.getUser().then(({ data: { user } }) => {
      if (user) {
        setUser(user)
        fetchChatHistory(user.id)
      }
    })
  }, [])

  async function fetchChatHistory(userId: string) {
    const { data, error } = await ((supabase as any).from as any)('chat_messages')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: true })

    if (error) {
      console.error(error)
    } else if (data && data.length > 0) {
      setMessages(data.map((d: any) => ({
        role: d.role,
        content: d.content,
        metadata: d.metadata
      })))
    } else {
      // Seed initial welcome greeting
      setMessages([
        {
          role: 'assistant',
          content: 'Welcome! I am your Nirogitanman wellness companion. I can help with Ayurvedic remedies, diet guidance, symptom analysis, and wellness tips. What would you like to know today?',
          metadata: { disclaimer: true }
        }
      ])
    }
  }

  async function handleSendMessage(text: string) {
    if (!text.trim() || !user) return

    const userMsg: ChatMessage = { role: 'user', content: text.trim() }
    setMessages(prev => [...prev, userMsg])
    setInputValue('')
    setTyping(true)

    // Save user message to database
    await ((supabase as any).from('chat_messages') as any).insert({
      user_id: user.id,
      role: 'user',
      content: text.trim()
    })

    try {
      const response = await getChatResponse(text, messages)
      setMessages(prev => [...prev, response])

      // Save assistant message to database
      await ((supabase as any).from('chat_messages') as any).insert({
        user_id: user.id,
        role: 'assistant',
        content: response.content,
        metadata: response.metadata as any
      })
    } catch (e: any) {
      toast('error', 'Chat Error', 'Could not get response. Please try again.')
    } finally {
      setTyping(false)
    }
  }

  async function handleClearChat() {
    if (!confirm('Are you sure you want to clear your chat history?')) return
    if (!user) return

    const { error } = await ((supabase as any).from as any)('chat_messages')
      .delete()
      .eq('user_id', user.id)

    if (error) {
      toast('error', 'Error', 'Could not clear chat history.')
    } else {
      setMessages([
        {
          role: 'assistant',
          content: 'Chat history cleared. How can I help you today?',
          metadata: { disclaimer: true }
        }
      ])
      toast('success', 'Chat Cleared', 'Your history has been reset.')
    }
  }

  return (
    <div className={styles.chatContainer}>
      <div className="page-header" style={{ marginBottom: 'var(--space-4)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h2 className="page-title">AI Wellness Chat</h2>
          <p className="page-subtitle">Symptom analysis and holistic health guidance.</p>
        </div>
        {messages.length > 1 && (
          <button className="btn btn-ghost btn-sm" onClick={handleClearChat} style={{ color: '#C0392B' }}>
            <RefreshCw size={14} style={{ marginRight: 4 }} /> Clear Chat
          </button>
        )}
      </div>

      <div className={styles.chatCard}>
        <div className={styles.chatMessages}>
          {messages.map((msg, idx) => (
            <React.Fragment key={idx}>
              {msg.metadata?.disclaimer && (
                <div className={styles.disclaimerCard}>
                  <ShieldAlert size={16} style={{ flexShrink: 0, marginTop: 2 }} />
                  <div>
                    <strong>Medical Disclaimer:</strong> Nirogitanman AI offers educational wellness guidelines based on Ayurvedic literature. It does not replace professional medical diagnosis, treatment, or clinical consultation.
                  </div>
                </div>
              )}

              <div className={`${styles.messageRow} ${msg.role === 'user' ? styles.user : styles.assistant}`}>
                <div className={styles.bubble}>
                  <div style={{ whiteSpace: 'pre-line' }}>{msg.content}</div>

                  {msg.metadata?.showBookCTA && (
                    <div className={styles.escalationCard}>
                      <span className={styles.escalationText}>
                        Your symptoms suggest checking in with a specialist.
                      </span>
                      <Link href={msg.metadata.ctaHref || '/patient/book'} className="btn btn-accent btn-sm">
                        {msg.metadata.ctaLabel || 'Book Consultation'} <ArrowRight size={14} />
                      </Link>
                    </div>
                  )}
                </div>
              </div>
            </React.Fragment>
          ))}

          {typing && (
            <div className={`${styles.messageRow} ${styles.assistant}`}>
              <div className={styles.bubble}>
                <div className={styles.typingIndicator}>
                  <span />
                  <span />
                  <span />
                </div>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Input area */}
        <div style={{ padding: '0 var(--space-6)' }}>
          {messages.length <= 2 && !typing && (
            <div>
              <div className={styles.suggestionsHeader}>Suggested Queries</div>
              <div className={styles.suggestionsGrid}>
                {SUGGESTED_PROMPTS.map((p, i) => (
                  <button
                    key={i}
                    className={styles.suggestionChip}
                    onClick={() => handleSendMessage(p)}
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        <form
          className={styles.chatInputForm}
          onSubmit={e => {
            e.preventDefault()
            handleSendMessage(inputValue)
          }}
        >
          <input
            type="text"
            className={styles.chatInput}
            placeholder="Describe your symptoms or ask a wellness question..."
            value={inputValue}
            onChange={e => setInputValue(e.target.value)}
            disabled={typing}
          />
          <button
            type="submit"
            className={styles.sendBtn}
            disabled={!inputValue.trim() || typing}
            aria-label="Send message"
          >
            <Send size={18} />
          </button>
        </form>
      </div>
    </div>
  )
}
