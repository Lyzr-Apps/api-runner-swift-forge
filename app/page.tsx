'use client'

import { useState, useEffect } from 'react'
import { callAIAgent } from '@/lib/aiAgent'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Label } from '@/components/ui/label'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Loader2, X, Send, Copy, Plus, Trash2, ChevronDown, ChevronUp, Check, AlertCircle, FileText, Download, Settings } from 'lucide-react'

// Agent ID
const API_ASSISTANT_AGENT_ID = '698c6cc2b8b6ba3689133dff'

// Theme colors - Monokai
const THEME_VARS = {
  '--background': '70 10% 12%',
  '--foreground': '60 30% 96%',
  '--card': '70 10% 16%',
  '--card-foreground': '60 30% 96%',
  '--popover': '70 10% 20%',
  '--popover-foreground': '60 30% 96%',
  '--primary': '52 100% 62%',
  '--primary-foreground': '70 10% 10%',
  '--secondary': '70 10% 22%',
  '--secondary-foreground': '60 30% 96%',
  '--accent': '80 80% 50%',
  '--accent-foreground': '70 10% 8%',
  '--destructive': '338 95% 55%',
  '--destructive-foreground': '0 0% 100%',
  '--muted': '70 10% 26%',
  '--muted-foreground': '50 6% 58%',
  '--border': '70 8% 22%',
  '--input': '70 8% 28%',
  '--ring': '80 76% 53%',
  '--sidebar-background': '70 8% 13%',
  '--sidebar-foreground': '60 30% 96%',
  '--sidebar-border': '70 8% 20%',
  '--sidebar-primary': '80 76% 53%',
  '--sidebar-primary-foreground': '70 8% 10%',
  '--sidebar-accent': '70 8% 20%',
  '--sidebar-accent-foreground': '60 30% 96%',
  '--radius': '0rem',
} as React.CSSProperties

// Types
interface RequestParam {
  key: string
  value: string
  enabled: boolean
}

interface RequestHeader {
  key: string
  value: string
  enabled: boolean
}

interface Collection {
  id: string
  name: string
  requests: SavedRequest[]
}

interface SavedRequest {
  id: string
  name: string
  method: string
  url: string
  params: RequestParam[]
  headers: RequestHeader[]
  body: string
  bodyType: string
  authType: string
  authToken: string
  authUsername: string
  authPassword: string
  authKey: string
  authValue: string
}

interface Environment {
  id: string
  name: string
  variables: { key: string; value: string }[]
}

interface HistoryItem {
  id: string
  method: string
  url: string
  timestamp: string
  status: number
  time: number
}

interface ResponseData {
  status: number
  statusText: string
  headers: Record<string, string>
  body: any
  time: number
  size: number
}

// Helper: Copy to clipboard
function copyToClipboard(text: string) {
  navigator.clipboard.writeText(text)
}

// Helper: Format JSON
function formatJSON(text: string): string {
  try {
    return JSON.stringify(JSON.parse(text), null, 2)
  } catch {
    return text
  }
}

// Helper: Substitute environment variables
function substituteVariables(text: string, variables: { key: string; value: string }[]): string {
  let result = text
  variables.forEach(v => {
    result = result.replace(new RegExp(`{{${v.key}}}`, 'g'), v.value)
  })
  return result
}

// Helper: Build URL with params
function buildURL(baseUrl: string, params: RequestParam[]): string {
  const enabledParams = params.filter(p => p.enabled && p.key)
  if (enabledParams.length === 0) return baseUrl

  const urlObj = new URL(baseUrl.startsWith('http') ? baseUrl : `https://${baseUrl}`)
  enabledParams.forEach(p => {
    urlObj.searchParams.set(p.key, p.value)
  })
  return urlObj.toString()
}

export default function Home() {
  // UI State
  const [showSampleData, setShowSampleData] = useState(false)
  const [activeView, setActiveView] = useState<'request' | 'collections' | 'environments'>('request')
  const [showAIHelp, setShowAIHelp] = useState(false)
  const [aiQuery, setAiQuery] = useState('')
  const [aiLoading, setAiLoading] = useState(false)
  const [aiResponse, setAiResponse] = useState<any>(null)
  const [copiedAI, setCopiedAI] = useState(false)

  // Request State
  const [method, setMethod] = useState('GET')
  const [url, setUrl] = useState('')
  const [params, setParams] = useState<RequestParam[]>([{ key: '', value: '', enabled: true }])
  const [headers, setHeaders] = useState<RequestHeader[]>([{ key: '', value: '', enabled: true }])
  const [body, setBody] = useState('')
  const [bodyType, setBodyType] = useState('raw')
  const [authType, setAuthType] = useState('none')
  const [authToken, setAuthToken] = useState('')
  const [authUsername, setAuthUsername] = useState('')
  const [authPassword, setAuthPassword] = useState('')
  const [authKey, setAuthKey] = useState('')
  const [authValue, setAuthValue] = useState('')

  // Response State
  const [sending, setSending] = useState(false)
  const [response, setResponse] = useState<ResponseData | null>(null)

  // Collections & Environment
  const [collections, setCollections] = useState<Collection[]>([])
  const [environments, setEnvironments] = useState<Environment[]>([])
  const [activeEnvironment, setActiveEnvironment] = useState<string>('')
  const [history, setHistory] = useState<HistoryItem[]>([])

  // Load from localStorage
  useEffect(() => {
    const savedCollections = localStorage.getItem('api_collections')
    const savedEnvironments = localStorage.getItem('api_environments')
    const savedHistory = localStorage.getItem('api_history')

    if (savedCollections) setCollections(JSON.parse(savedCollections))
    if (savedEnvironments) setEnvironments(JSON.parse(savedEnvironments))
    if (savedHistory) setHistory(JSON.parse(savedHistory))
  }, [])

  // Save to localStorage
  useEffect(() => {
    localStorage.setItem('api_collections', JSON.stringify(collections))
  }, [collections])

  useEffect(() => {
    localStorage.setItem('api_environments', JSON.stringify(environments))
  }, [environments])

  useEffect(() => {
    localStorage.setItem('api_history', JSON.stringify(history))
  }, [history])

  // Sample data
  useEffect(() => {
    if (showSampleData) {
      setCollections([
        {
          id: '1',
          name: 'User Management API',
          requests: [
            {
              id: 'r1',
              name: 'Get All Users',
              method: 'GET',
              url: '{{BASE_URL}}/users',
              params: [],
              headers: [{ key: 'Authorization', value: 'Bearer {{TOKEN}}', enabled: true }],
              body: '',
              bodyType: 'raw',
              authType: 'bearer',
              authToken: '{{TOKEN}}',
              authUsername: '',
              authPassword: '',
              authKey: '',
              authValue: '',
            },
            {
              id: 'r2',
              name: 'Create User',
              method: 'POST',
              url: '{{BASE_URL}}/users',
              params: [],
              headers: [{ key: 'Content-Type', value: 'application/json', enabled: true }],
              body: '{\n  "name": "John Doe",\n  "email": "john@example.com",\n  "role": "admin"\n}',
              bodyType: 'raw',
              authType: 'bearer',
              authToken: '{{TOKEN}}',
              authUsername: '',
              authPassword: '',
              authKey: '',
              authValue: '',
            },
          ],
        },
        {
          id: '2',
          name: 'Product API',
          requests: [
            {
              id: 'r3',
              name: 'List Products',
              method: 'GET',
              url: '{{BASE_URL}}/products',
              params: [{ key: 'category', value: 'electronics', enabled: true }],
              headers: [],
              body: '',
              bodyType: 'raw',
              authType: 'none',
              authToken: '',
              authUsername: '',
              authPassword: '',
              authKey: '',
              authValue: '',
            },
          ],
        },
      ])

      setEnvironments([
        {
          id: 'e1',
          name: 'Development',
          variables: [
            { key: 'BASE_URL', value: 'https://api-dev.example.com' },
            { key: 'TOKEN', value: 'dev_token_12345' },
          ],
        },
        {
          id: 'e2',
          name: 'Production',
          variables: [
            { key: 'BASE_URL', value: 'https://api.example.com' },
            { key: 'TOKEN', value: 'prod_token_67890' },
          ],
        },
      ])

      setActiveEnvironment('e1')

      setHistory([
        { id: 'h1', method: 'GET', url: 'https://api-dev.example.com/users', timestamp: new Date(Date.now() - 300000).toISOString(), status: 200, time: 245 },
        { id: 'h2', method: 'POST', url: 'https://api-dev.example.com/users', timestamp: new Date(Date.now() - 600000).toISOString(), status: 201, time: 312 },
        { id: 'h3', method: 'GET', url: 'https://api-dev.example.com/products', timestamp: new Date(Date.now() - 900000).toISOString(), status: 200, time: 198 },
      ])

      setMethod('POST')
      setUrl('{{BASE_URL}}/users')
      setBody('{\n  "name": "Jane Smith",\n  "email": "jane@example.com",\n  "role": "user"\n}')
      setHeaders([
        { key: 'Content-Type', value: 'application/json', enabled: true },
        { key: 'Authorization', value: 'Bearer {{TOKEN}}', enabled: true },
      ])
      setAuthType('bearer')
      setAuthToken('{{TOKEN}}')

      setResponse({
        status: 201,
        statusText: 'Created',
        headers: {
          'content-type': 'application/json',
          'x-request-id': 'req_abc123',
        },
        body: {
          id: 'usr_xyz789',
          name: 'Jane Smith',
          email: 'jane@example.com',
          role: 'user',
          created_at: '2026-02-11T12:00:00Z',
        },
        time: 287,
        size: 1.2,
      })
    } else {
      setCollections([])
      setEnvironments([])
      setHistory([])
      setActiveEnvironment('')
      setMethod('GET')
      setUrl('')
      setBody('')
      setParams([{ key: '', value: '', enabled: true }])
      setHeaders([{ key: '', value: '', enabled: true }])
      setAuthType('none')
      setAuthToken('')
      setResponse(null)
    }
  }, [showSampleData])

  // Send request
  const sendRequest = async () => {
    setSending(true)
    setResponse(null)

    try {
      const activeEnv = environments.find(e => e.id === activeEnvironment)
      const vars = activeEnv?.variables ?? []

      const resolvedUrl = substituteVariables(url, vars)
      const fullUrl = buildURL(resolvedUrl, params)

      const enabledHeaders: Record<string, string> = {}
      headers.filter(h => h.enabled && h.key).forEach(h => {
        enabledHeaders[h.key] = substituteVariables(h.value, vars)
      })

      // Add auth headers
      if (authType === 'bearer' && authToken) {
        enabledHeaders['Authorization'] = `Bearer ${substituteVariables(authToken, vars)}`
      } else if (authType === 'basic' && authUsername && authPassword) {
        const credentials = btoa(`${authUsername}:${authPassword}`)
        enabledHeaders['Authorization'] = `Basic ${credentials}`
      } else if (authType === 'apikey' && authKey && authValue) {
        enabledHeaders[authKey] = substituteVariables(authValue, vars)
      }

      const requestOptions: RequestInit = {
        method,
        headers: enabledHeaders,
      }

      if (method !== 'GET' && method !== 'HEAD' && body) {
        requestOptions.body = substituteVariables(body, vars)
      }

      const startTime = performance.now()
      const res = await fetch(fullUrl, requestOptions)
      const endTime = performance.now()

      const responseHeaders: Record<string, string> = {}
      res.headers.forEach((value, key) => {
        responseHeaders[key] = value
      })

      const contentType = res.headers.get('content-type') || ''
      let responseBody: any

      if (contentType.includes('application/json')) {
        responseBody = await res.json()
      } else {
        responseBody = await res.text()
      }

      const responseSize = new Blob([JSON.stringify(responseBody)]).size / 1024

      const responseData: ResponseData = {
        status: res.status,
        statusText: res.statusText,
        headers: responseHeaders,
        body: responseBody,
        time: Math.round(endTime - startTime),
        size: parseFloat(responseSize.toFixed(2)),
      }

      setResponse(responseData)

      // Add to history
      const historyItem: HistoryItem = {
        id: `h${Date.now()}`,
        method,
        url: fullUrl,
        timestamp: new Date().toISOString(),
        status: res.status,
        time: responseData.time,
      }
      setHistory(prev => [historyItem, ...prev].slice(0, 50))

    } catch (error) {
      setResponse({
        status: 0,
        statusText: 'Error',
        headers: {},
        body: { error: error instanceof Error ? error.message : 'Network error' },
        time: 0,
        size: 0,
      })
    } finally {
      setSending(false)
    }
  }

  // AI Help
  const callAIHelp = async () => {
    if (!aiQuery.trim()) return

    setAiLoading(true)
    setAiResponse(null)

    const result = await callAIAgent(aiQuery, API_ASSISTANT_AGENT_ID)

    if (result.success) {
      setAiResponse(result.response)
    } else {
      setAiResponse({
        status: 'error',
        result: {
          data: {
            suggestion: 'Error',
            explanation: result.error || 'Failed to get AI assistance',
            status: 'error',
          },
        },
      })
    }

    setAiLoading(false)
  }

  // Copy AI content
  const copyAIContent = () => {
    const content = aiResponse?.result?.data?.generated_content
    if (content) {
      copyToClipboard(content)
      setCopiedAI(true)
      setTimeout(() => setCopiedAI(false), 2000)
    }
  }

  // Insert AI content to body
  const insertAIContent = () => {
    const content = aiResponse?.result?.data?.generated_content
    if (content) {
      setBody(content)
      setShowAIHelp(false)
    }
  }

  // Method color
  const getMethodColor = (m: string) => {
    switch (m) {
      case 'GET': return 'bg-green-600'
      case 'POST': return 'bg-blue-600'
      case 'PUT': return 'bg-orange-600'
      case 'DELETE': return 'bg-red-600'
      case 'PATCH': return 'bg-purple-600'
      default: return 'bg-gray-600'
    }
  }

  // Status color
  const getStatusColor = (status: number) => {
    if (status >= 200 && status < 300) return 'text-green-500'
    if (status >= 300 && status < 400) return 'text-blue-500'
    if (status >= 400 && status < 500) return 'text-orange-500'
    if (status >= 500) return 'text-red-500'
    return 'text-gray-500'
  }

  // Save request
  const saveRequest = () => {
    const requestName = prompt('Enter request name:')
    if (!requestName) return

    const collectionName = prompt('Enter collection name (or leave empty for "Default"):')
    const targetCollectionName = collectionName || 'Default'

    const newRequest: SavedRequest = {
      id: `r${Date.now()}`,
      name: requestName,
      method,
      url,
      params,
      headers,
      body,
      bodyType,
      authType,
      authToken,
      authUsername,
      authPassword,
      authKey,
      authValue,
    }

    setCollections(prev => {
      const existing = prev.find(c => c.name === targetCollectionName)
      if (existing) {
        return prev.map(c =>
          c.name === targetCollectionName
            ? { ...c, requests: [...c.requests, newRequest] }
            : c
        )
      } else {
        return [...prev, { id: `c${Date.now()}`, name: targetCollectionName, requests: [newRequest] }]
      }
    })
  }

  // Load request
  const loadRequest = (req: SavedRequest) => {
    setMethod(req.method)
    setUrl(req.url)
    setParams(req.params.length > 0 ? req.params : [{ key: '', value: '', enabled: true }])
    setHeaders(req.headers.length > 0 ? req.headers : [{ key: '', value: '', enabled: true }])
    setBody(req.body)
    setBodyType(req.bodyType)
    setAuthType(req.authType)
    setAuthToken(req.authToken)
    setAuthUsername(req.authUsername)
    setAuthPassword(req.authPassword)
    setAuthKey(req.authKey)
    setAuthValue(req.authValue)
    setActiveView('request')
  }

  return (
    <div style={THEME_VARS} className="min-h-screen bg-background text-foreground font-sans">
      {/* Header */}
      <div className="border-b border-border bg-card">
        <div className="px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <h1 className="text-xl font-bold text-foreground">API Workspace</h1>
            <div className="flex items-center gap-2">
              <Button
                variant={activeView === 'request' ? 'default' : 'secondary'}
                size="sm"
                onClick={() => setActiveView('request')}
                className="rounded-none"
              >
                Request
              </Button>
              <Button
                variant={activeView === 'collections' ? 'default' : 'secondary'}
                size="sm"
                onClick={() => setActiveView('collections')}
                className="rounded-none"
              >
                Collections
              </Button>
              <Button
                variant={activeView === 'environments' ? 'default' : 'secondary'}
                size="sm"
                onClick={() => setActiveView('environments')}
                className="rounded-none"
              >
                Environments
              </Button>
            </div>
          </div>

          <div className="flex items-center gap-4">
            {environments.length > 0 && (
              <Select value={activeEnvironment} onValueChange={setActiveEnvironment}>
                <SelectTrigger className="w-48 rounded-none border-border bg-input">
                  <SelectValue placeholder="No environment" />
                </SelectTrigger>
                <SelectContent className="rounded-none">
                  {environments.map(env => (
                    <SelectItem key={env.id} value={env.id} className="rounded-none">
                      {env.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}

            <div className="flex items-center gap-2">
              <Label htmlFor="sample-toggle" className="text-sm text-muted-foreground cursor-pointer">
                Sample Data
              </Label>
              <button
                id="sample-toggle"
                onClick={() => setShowSampleData(!showSampleData)}
                className={`w-11 h-6 rounded-none border transition-colors ${
                  showSampleData ? 'bg-primary border-primary' : 'bg-input border-border'
                }`}
              >
                <div
                  className={`w-5 h-5 bg-background transition-transform ${
                    showSampleData ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex h-[calc(100vh-61px)]">
        {/* Left Sidebar */}
        <div className="w-64 border-r border-border bg-sidebar-background overflow-y-auto">
          <div className="p-4">
            <h3 className="text-xs font-bold text-sidebar-foreground mb-3 uppercase tracking-wide">Collections</h3>

            {collections.length === 0 ? (
              <p className="text-xs text-muted-foreground">No collections yet</p>
            ) : (
              <div className="space-y-2">
                {collections.map(collection => (
                  <div key={collection.id}>
                    <div className="text-sm font-medium text-sidebar-foreground mb-1">{collection.name}</div>
                    <div className="space-y-1 ml-3">
                      {collection.requests.map(req => (
                        <button
                          key={req.id}
                          onClick={() => loadRequest(req)}
                          className="w-full flex items-center gap-2 px-2 py-1 text-xs hover:bg-sidebar-accent rounded-none transition-colors text-left"
                        >
                          <Badge className={`${getMethodColor(req.method)} text-white text-xs px-1.5 rounded-none`}>
                            {req.method}
                          </Badge>
                          <span className="text-sidebar-foreground truncate">{req.name}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}

            <h3 className="text-xs font-bold text-sidebar-foreground mb-3 mt-6 uppercase tracking-wide">History</h3>

            {history.length === 0 ? (
              <p className="text-xs text-muted-foreground">No history yet</p>
            ) : (
              <div className="space-y-1">
                {history.slice(0, 10).map(item => (
                  <div key={item.id} className="text-xs p-2 hover:bg-sidebar-accent rounded-none transition-colors">
                    <div className="flex items-center gap-2 mb-1">
                      <Badge className={`${getMethodColor(item.method)} text-white text-xs px-1.5 rounded-none`}>
                        {item.method}
                      </Badge>
                      <span className={`${getStatusColor(item.status)} font-medium`}>{item.status}</span>
                    </div>
                    <div className="text-muted-foreground truncate font-mono">{item.url}</div>
                    <div className="text-muted-foreground mt-1">{item.time}ms • {new Date(item.timestamp).toLocaleTimeString()}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Main Panel */}
        <div className="flex-1 flex flex-col overflow-hidden">
          {activeView === 'request' && (
            <>
              {/* Request Builder */}
              <div className="flex-1 overflow-y-auto p-6">
                <Card className="rounded-none border-border bg-card">
                  <CardHeader>
                    <CardTitle className="text-foreground">Request Builder</CardTitle>
                    <CardDescription className="text-muted-foreground">
                      Configure and send HTTP requests with AI assistance
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    {/* URL Bar */}
                    <div className="flex gap-2 mb-6">
                      <Select value={method} onValueChange={setMethod}>
                        <SelectTrigger className="w-32 rounded-none border-border bg-input font-medium">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent className="rounded-none">
                          <SelectItem value="GET" className="rounded-none">GET</SelectItem>
                          <SelectItem value="POST" className="rounded-none">POST</SelectItem>
                          <SelectItem value="PUT" className="rounded-none">PUT</SelectItem>
                          <SelectItem value="PATCH" className="rounded-none">PATCH</SelectItem>
                          <SelectItem value="DELETE" className="rounded-none">DELETE</SelectItem>
                          <SelectItem value="OPTIONS" className="rounded-none">OPTIONS</SelectItem>
                          <SelectItem value="HEAD" className="rounded-none">HEAD</SelectItem>
                        </SelectContent>
                      </Select>

                      <Input
                        value={url}
                        onChange={(e) => setUrl(e.target.value)}
                        placeholder="https://api.example.com/endpoint or {{BASE_URL}}/endpoint"
                        className="flex-1 rounded-none border-border bg-input font-mono"
                      />

                      <Button
                        onClick={sendRequest}
                        disabled={sending || !url}
                        className="rounded-none bg-primary text-primary-foreground hover:bg-primary/90"
                      >
                        {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4 mr-2" />}
                        Send
                      </Button>

                      <Button
                        onClick={saveRequest}
                        variant="secondary"
                        disabled={!url}
                        className="rounded-none"
                      >
                        Save
                      </Button>

                      <Button
                        onClick={() => setShowAIHelp(true)}
                        variant="outline"
                        className="rounded-none border-border bg-accent text-accent-foreground"
                      >
                        AI Help
                      </Button>
                    </div>

                    {/* Request Tabs */}
                    <Tabs defaultValue="params" className="w-full">
                      <TabsList className="rounded-none bg-muted border-b border-border w-full justify-start">
                        <TabsTrigger value="params" className="rounded-none">Params</TabsTrigger>
                        <TabsTrigger value="headers" className="rounded-none">Headers</TabsTrigger>
                        <TabsTrigger value="body" className="rounded-none">Body</TabsTrigger>
                        <TabsTrigger value="auth" className="rounded-none">Auth</TabsTrigger>
                      </TabsList>

                      <TabsContent value="params" className="mt-4">
                        <div className="space-y-2">
                          {params.map((param, idx) => (
                            <div key={idx} className="flex gap-2 items-center">
                              <input
                                type="checkbox"
                                checked={param.enabled}
                                onChange={(e) => {
                                  const newParams = [...params]
                                  newParams[idx].enabled = e.target.checked
                                  setParams(newParams)
                                }}
                                className="w-4 h-4"
                              />
                              <Input
                                placeholder="Key"
                                value={param.key}
                                onChange={(e) => {
                                  const newParams = [...params]
                                  newParams[idx].key = e.target.value
                                  setParams(newParams)
                                }}
                                className="flex-1 rounded-none border-border bg-input"
                              />
                              <Input
                                placeholder="Value"
                                value={param.value}
                                onChange={(e) => {
                                  const newParams = [...params]
                                  newParams[idx].value = e.target.value
                                  setParams(newParams)
                                }}
                                className="flex-1 rounded-none border-border bg-input"
                              />
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => setParams(params.filter((_, i) => i !== idx))}
                                className="rounded-none"
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          ))}
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => setParams([...params, { key: '', value: '', enabled: true }])}
                            className="rounded-none"
                          >
                            <Plus className="h-4 w-4 mr-2" />
                            Add Param
                          </Button>
                        </div>
                      </TabsContent>

                      <TabsContent value="headers" className="mt-4">
                        <div className="space-y-2">
                          {headers.map((header, idx) => (
                            <div key={idx} className="flex gap-2 items-center">
                              <input
                                type="checkbox"
                                checked={header.enabled}
                                onChange={(e) => {
                                  const newHeaders = [...headers]
                                  newHeaders[idx].enabled = e.target.checked
                                  setHeaders(newHeaders)
                                }}
                                className="w-4 h-4"
                              />
                              <Input
                                placeholder="Key"
                                value={header.key}
                                onChange={(e) => {
                                  const newHeaders = [...headers]
                                  newHeaders[idx].key = e.target.value
                                  setHeaders(newHeaders)
                                }}
                                className="flex-1 rounded-none border-border bg-input"
                              />
                              <Input
                                placeholder="Value"
                                value={header.value}
                                onChange={(e) => {
                                  const newHeaders = [...headers]
                                  newHeaders[idx].value = e.target.value
                                  setHeaders(newHeaders)
                                }}
                                className="flex-1 rounded-none border-border bg-input"
                              />
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => setHeaders(headers.filter((_, i) => i !== idx))}
                                className="rounded-none"
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          ))}
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => setHeaders([...headers, { key: '', value: '', enabled: true }])}
                            className="rounded-none"
                          >
                            <Plus className="h-4 w-4 mr-2" />
                            Add Header
                          </Button>
                        </div>
                      </TabsContent>

                      <TabsContent value="body" className="mt-4">
                        <div className="space-y-4">
                          <div className="flex gap-2">
                            <Button
                              size="sm"
                              variant={bodyType === 'raw' ? 'default' : 'outline'}
                              onClick={() => setBodyType('raw')}
                              className="rounded-none"
                            >
                              Raw
                            </Button>
                            <Button
                              size="sm"
                              variant={bodyType === 'form' ? 'default' : 'outline'}
                              onClick={() => setBodyType('form')}
                              className="rounded-none"
                            >
                              Form Data
                            </Button>
                            <Button
                              size="sm"
                              variant={bodyType === 'urlencoded' ? 'default' : 'outline'}
                              onClick={() => setBodyType('urlencoded')}
                              className="rounded-none"
                            >
                              URL Encoded
                            </Button>
                          </div>

                          <Textarea
                            value={body}
                            onChange={(e) => setBody(e.target.value)}
                            placeholder="Request body (JSON, XML, text...)"
                            className="min-h-64 rounded-none border-border bg-input font-mono text-sm"
                          />

                          <div className="flex gap-2">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => setBody(formatJSON(body))}
                              className="rounded-none"
                            >
                              Format JSON
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => copyToClipboard(body)}
                              className="rounded-none"
                            >
                              <Copy className="h-4 w-4 mr-2" />
                              Copy
                            </Button>
                          </div>
                        </div>
                      </TabsContent>

                      <TabsContent value="auth" className="mt-4">
                        <div className="space-y-4">
                          <Select value={authType} onValueChange={setAuthType}>
                            <SelectTrigger className="w-64 rounded-none border-border bg-input">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent className="rounded-none">
                              <SelectItem value="none" className="rounded-none">No Auth</SelectItem>
                              <SelectItem value="bearer" className="rounded-none">Bearer Token</SelectItem>
                              <SelectItem value="basic" className="rounded-none">Basic Auth</SelectItem>
                              <SelectItem value="apikey" className="rounded-none">API Key</SelectItem>
                            </SelectContent>
                          </Select>

                          {authType === 'bearer' && (
                            <div>
                              <Label className="text-foreground mb-2 block">Token</Label>
                              <Input
                                value={authToken}
                                onChange={(e) => setAuthToken(e.target.value)}
                                placeholder="Bearer token or {{TOKEN}}"
                                className="rounded-none border-border bg-input font-mono"
                              />
                            </div>
                          )}

                          {authType === 'basic' && (
                            <div className="space-y-3">
                              <div>
                                <Label className="text-foreground mb-2 block">Username</Label>
                                <Input
                                  value={authUsername}
                                  onChange={(e) => setAuthUsername(e.target.value)}
                                  placeholder="Username"
                                  className="rounded-none border-border bg-input"
                                />
                              </div>
                              <div>
                                <Label className="text-foreground mb-2 block">Password</Label>
                                <Input
                                  type="password"
                                  value={authPassword}
                                  onChange={(e) => setAuthPassword(e.target.value)}
                                  placeholder="Password"
                                  className="rounded-none border-border bg-input"
                                />
                              </div>
                            </div>
                          )}

                          {authType === 'apikey' && (
                            <div className="space-y-3">
                              <div>
                                <Label className="text-foreground mb-2 block">Header Key</Label>
                                <Input
                                  value={authKey}
                                  onChange={(e) => setAuthKey(e.target.value)}
                                  placeholder="X-API-Key"
                                  className="rounded-none border-border bg-input"
                                />
                              </div>
                              <div>
                                <Label className="text-foreground mb-2 block">Value</Label>
                                <Input
                                  value={authValue}
                                  onChange={(e) => setAuthValue(e.target.value)}
                                  placeholder="API key value"
                                  className="rounded-none border-border bg-input font-mono"
                                />
                              </div>
                            </div>
                          )}
                        </div>
                      </TabsContent>
                    </Tabs>
                  </CardContent>
                </Card>

                {/* Response */}
                {response && (
                  <Card className="rounded-none border-border bg-card mt-6">
                    <CardHeader>
                      <div className="flex items-center justify-between">
                        <CardTitle className="text-foreground">Response</CardTitle>
                        <div className="flex items-center gap-4">
                          <Badge className={`${getStatusColor(response.status)} bg-transparent border rounded-none font-bold`}>
                            {response.status} {response.statusText}
                          </Badge>
                          <span className="text-sm text-muted-foreground">{response.time}ms</span>
                          <span className="text-sm text-muted-foreground">{response.size}KB</span>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent>
                      <Tabs defaultValue="body">
                        <TabsList className="rounded-none bg-muted border-b border-border w-full justify-start">
                          <TabsTrigger value="body" className="rounded-none">Body</TabsTrigger>
                          <TabsTrigger value="headers" className="rounded-none">Headers</TabsTrigger>
                        </TabsList>

                        <TabsContent value="body" className="mt-4">
                          <div className="space-y-2">
                            <div className="flex justify-end">
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => copyToClipboard(JSON.stringify(response.body, null, 2))}
                                className="rounded-none"
                              >
                                <Copy className="h-4 w-4 mr-2" />
                                Copy
                              </Button>
                            </div>
                            <pre className="bg-muted p-4 rounded-none overflow-x-auto text-sm font-mono border border-border">
                              {JSON.stringify(response.body, null, 2)}
                            </pre>
                          </div>
                        </TabsContent>

                        <TabsContent value="headers" className="mt-4">
                          <div className="space-y-2">
                            {Object.entries(response.headers).map(([key, value]) => (
                              <div key={key} className="flex gap-4 p-2 bg-muted rounded-none border border-border">
                                <span className="font-medium text-foreground w-48">{key}</span>
                                <span className="text-muted-foreground font-mono text-sm">{value}</span>
                              </div>
                            ))}
                          </div>
                        </TabsContent>
                      </Tabs>
                    </CardContent>
                  </Card>
                )}
              </div>
            </>
          )}

          {activeView === 'collections' && (
            <div className="flex-1 overflow-y-auto p-6">
              <Card className="rounded-none border-border bg-card">
                <CardHeader>
                  <CardTitle className="text-foreground">Collections</CardTitle>
                  <CardDescription className="text-muted-foreground">
                    Organize your API requests into collections
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {collections.length === 0 ? (
                    <div className="text-center py-12">
                      <FileText className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                      <p className="text-muted-foreground mb-4">No collections yet</p>
                      <p className="text-sm text-muted-foreground">Save requests from the Request Builder to create collections</p>
                    </div>
                  ) : (
                    <div className="space-y-6">
                      {collections.map(collection => (
                        <div key={collection.id} className="border border-border rounded-none p-4">
                          <div className="flex items-center justify-between mb-4">
                            <h3 className="font-bold text-foreground">{collection.name}</h3>
                            <Button
                              size="sm"
                              variant="destructive"
                              onClick={() => setCollections(collections.filter(c => c.id !== collection.id))}
                              className="rounded-none"
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                          <div className="space-y-2">
                            {collection.requests.map(req => (
                              <div
                                key={req.id}
                                className="flex items-center gap-3 p-3 bg-muted hover:bg-secondary rounded-none cursor-pointer transition-colors"
                                onClick={() => loadRequest(req)}
                              >
                                <Badge className={`${getMethodColor(req.method)} text-white rounded-none`}>
                                  {req.method}
                                </Badge>
                                <div className="flex-1">
                                  <div className="font-medium text-foreground">{req.name}</div>
                                  <div className="text-xs text-muted-foreground font-mono">{req.url}</div>
                                </div>
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  onClick={(e) => {
                                    e.stopPropagation()
                                    setCollections(collections.map(c =>
                                      c.id === collection.id
                                        ? { ...c, requests: c.requests.filter(r => r.id !== req.id) }
                                        : c
                                    ))
                                  }}
                                  className="rounded-none"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              </div>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          )}

          {activeView === 'environments' && (
            <div className="flex-1 overflow-y-auto p-6">
              <Card className="rounded-none border-border bg-card">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle className="text-foreground">Environments</CardTitle>
                      <CardDescription className="text-muted-foreground">
                        Manage variables for different environments
                      </CardDescription>
                    </div>
                    <Button
                      onClick={() => {
                        const name = prompt('Environment name:')
                        if (name) {
                          setEnvironments([...environments, {
                            id: `e${Date.now()}`,
                            name,
                            variables: [{ key: '', value: '' }],
                          }])
                        }
                      }}
                      className="rounded-none bg-primary text-primary-foreground"
                    >
                      <Plus className="h-4 w-4 mr-2" />
                      New Environment
                    </Button>
                  </div>
                </CardHeader>
                <CardContent>
                  {environments.length === 0 ? (
                    <div className="text-center py-12">
                      <Settings className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                      <p className="text-muted-foreground mb-4">No environments yet</p>
                      <p className="text-sm text-muted-foreground">Create environments to manage variables like BASE_URL, API_KEY, etc.</p>
                    </div>
                  ) : (
                    <div className="space-y-6">
                      {environments.map(env => (
                        <div key={env.id} className="border border-border rounded-none p-4">
                          <div className="flex items-center justify-between mb-4">
                            <div className="flex items-center gap-3">
                              <h3 className="font-bold text-foreground">{env.name}</h3>
                              {activeEnvironment === env.id && (
                                <Badge className="bg-accent text-accent-foreground rounded-none">Active</Badge>
                              )}
                            </div>
                            <div className="flex items-center gap-2">
                              {activeEnvironment !== env.id && (
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => setActiveEnvironment(env.id)}
                                  className="rounded-none"
                                >
                                  Activate
                                </Button>
                              )}
                              <Button
                                size="sm"
                                variant="destructive"
                                onClick={() => {
                                  setEnvironments(environments.filter(e => e.id !== env.id))
                                  if (activeEnvironment === env.id) setActiveEnvironment('')
                                }}
                                className="rounded-none"
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          </div>

                          <div className="space-y-2">
                            {env.variables.map((variable, idx) => (
                              <div key={idx} className="flex gap-2">
                                <Input
                                  placeholder="Key"
                                  value={variable.key}
                                  onChange={(e) => {
                                    setEnvironments(environments.map(e =>
                                      e.id === env.id
                                        ? {
                                            ...e,
                                            variables: e.variables.map((v, i) =>
                                              i === idx ? { ...v, key: e.target.value } : v
                                            ),
                                          }
                                        : e
                                    ))
                                  }}
                                  className="flex-1 rounded-none border-border bg-input"
                                />
                                <Input
                                  placeholder="Value"
                                  value={variable.value}
                                  onChange={(e) => {
                                    setEnvironments(environments.map(e =>
                                      e.id === env.id
                                        ? {
                                            ...e,
                                            variables: e.variables.map((v, i) =>
                                              i === idx ? { ...v, value: e.target.value } : v
                                            ),
                                          }
                                        : e
                                    ))
                                  }}
                                  className="flex-1 rounded-none border-border bg-input font-mono"
                                />
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  onClick={() => {
                                    setEnvironments(environments.map(e =>
                                      e.id === env.id
                                        ? { ...e, variables: e.variables.filter((_, i) => i !== idx) }
                                        : e
                                    ))
                                  }}
                                  className="rounded-none"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              </div>
                            ))}
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => {
                                setEnvironments(environments.map(e =>
                                  e.id === env.id
                                    ? { ...e, variables: [...e.variables, { key: '', value: '' }] }
                                    : e
                                ))
                              }}
                              className="rounded-none"
                            >
                              <Plus className="h-4 w-4 mr-2" />
                              Add Variable
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          )}
        </div>
      </div>

      {/* AI Help Modal */}
      {showAIHelp && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4">
          <Card className="w-full max-w-2xl rounded-none border-border bg-card max-h-[90vh] overflow-hidden flex flex-col">
            <CardHeader className="border-b border-border">
              <div className="flex items-center justify-between">
                <CardTitle className="text-foreground">AI Assistant</CardTitle>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => setShowAIHelp(false)}
                  className="rounded-none"
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
              <CardDescription className="text-muted-foreground">
                Get help generating requests, parsing cURL, explaining errors, and more
              </CardDescription>
            </CardHeader>

            <CardContent className="flex-1 overflow-y-auto p-6">
              <div className="space-y-4">
                <div>
                  <Label className="text-foreground mb-2 block">Ask the AI Assistant</Label>
                  <Textarea
                    value={aiQuery}
                    onChange={(e) => setAiQuery(e.target.value)}
                    placeholder="Example: Generate JSON body for user creation with name, email, and role fields"
                    className="min-h-24 rounded-none border-border bg-input"
                  />
                </div>

                <Button
                  onClick={callAIHelp}
                  disabled={aiLoading || !aiQuery.trim()}
                  className="w-full rounded-none bg-primary text-primary-foreground"
                >
                  {aiLoading ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Send className="h-4 w-4 mr-2" />}
                  Ask AI
                </Button>

                {aiResponse && (
                  <div className="space-y-4 mt-6">
                    {aiResponse.result?.data?.suggestion && (
                      <div className="p-4 bg-muted rounded-none border border-border">
                        <div className="font-semibold text-foreground mb-2">Suggestion</div>
                        <p className="text-sm text-foreground">{aiResponse.result.data.suggestion}</p>
                      </div>
                    )}

                    {aiResponse.result?.data?.generated_content && (
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <div className="font-semibold text-foreground">Generated Content</div>
                          <div className="flex gap-2">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={copyAIContent}
                              className="rounded-none"
                            >
                              {copiedAI ? <Check className="h-4 w-4 mr-2" /> : <Copy className="h-4 w-4 mr-2" />}
                              {copiedAI ? 'Copied' : 'Copy'}
                            </Button>
                            <Button
                              size="sm"
                              variant="default"
                              onClick={insertAIContent}
                              className="rounded-none bg-primary text-primary-foreground"
                            >
                              Insert to Body
                            </Button>
                          </div>
                        </div>
                        <pre className="bg-muted p-4 rounded-none overflow-x-auto text-sm font-mono border border-border">
                          {aiResponse.result.data.generated_content}
                        </pre>
                      </div>
                    )}

                    {aiResponse.result?.data?.explanation && (
                      <div className="p-4 bg-muted rounded-none border border-border">
                        <div className="font-semibold text-foreground mb-2">Explanation</div>
                        <p className="text-sm text-foreground leading-relaxed">{aiResponse.result.data.explanation}</p>
                      </div>
                    )}

                    {aiResponse.result?.data?.status && (
                      <div className="flex items-center gap-2">
                        <span className="text-sm text-muted-foreground">Status:</span>
                        <Badge className={`rounded-none ${aiResponse.result.data.status === 'ready' ? 'bg-green-600' : 'bg-gray-600'} text-white`}>
                          {aiResponse.result.data.status}
                        </Badge>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Agent Status */}
      <div className="fixed bottom-4 right-4 z-40">
        <Card className="rounded-none border-border bg-card w-80">
          <CardContent className="p-3">
            <div className="flex items-center gap-3">
              <div className={`w-2 h-2 rounded-full ${sending || aiLoading ? 'bg-accent animate-pulse' : 'bg-green-600'}`} />
              <div className="flex-1">
                <div className="text-xs font-medium text-foreground">API Assistant Agent</div>
                <div className="text-xs text-muted-foreground">
                  {sending ? 'Sending request...' : aiLoading ? 'Getting AI help...' : 'Ready'}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
