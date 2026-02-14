import React, { useEffect, useState, useRef } from 'react'
import Button from '@/components/ui/Button'
import Input from '@/components/ui/Input'
import { SiteInfo, webuiPrefix } from '@/lib/constants'
import AppSettings from '@/components/AppSettings'
import { TabsList, TabsTrigger } from '@/components/ui/Tabs'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/Select'
import Separator from '@/components/ui/Separator'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/Dialog'
import { useSettingsStore } from '@/stores/settings'
import { useAuthStore } from '@/stores/state'
import { cn } from '@/lib/utils'
import { useTranslation } from 'react-i18next'
import { navigationService } from '@/services/navigation'
import { ZapIcon, GithubIcon, LogOutIcon, Plus } from 'lucide-react'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/Tooltip'
import { getWorkspaces } from '@/api/lightrag'

interface NavigationTabProps {
  value: string
  currentTab: string
  children: React.ReactNode
}

function NavigationTab({ value, currentTab, children }: NavigationTabProps) {
  return (
    <TabsTrigger
      value={value}
      className={cn(
        'cursor-pointer px-2 py-1 transition-all',
        currentTab === value ? '!bg-emerald-400 !text-zinc-50' : 'hover:bg-background/60'
      )}
    >
      {children}
    </TabsTrigger>
  )
}

const WORKSPACE_DEFAULT_VALUE = '__default__'

function WorkspaceSelectorDropdown() {
  const { t } = useTranslation()
  const workspace = useSettingsStore.use.workspace()
  const setWorkspace = useSettingsStore.use.setWorkspace()
  const [list, setList] = useState<string[]>([])
  const [loading, setLoading] = useState(true)
  const [customOpen, setCustomOpen] = useState(false)
  const [customValue, setCustomValue] = useState('')
  const [selectOpen, setSelectOpen] = useState(false)
  const customInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    getWorkspaces()
      .then((res) => setList(res.workspaces ?? []))
      .catch(() => setList([]))
      .finally(() => setLoading(false))
  }, [])

  const options = list.filter((w) => w !== '')
  if (workspace && !options.includes(workspace)) {
    options.unshift(workspace)
  }
  const displayValue = workspace || WORKSPACE_DEFAULT_VALUE
  const safeValue =
    displayValue === WORKSPACE_DEFAULT_VALUE || options.includes(displayValue)
      ? displayValue
      : WORKSPACE_DEFAULT_VALUE

  const handleCustomSubmit = () => {
    const trimmed = customValue.trim()
    if (trimmed) {
      setWorkspace(trimmed)
      setCustomOpen(false)
      setCustomValue('')
    }
  }

  const handleCustomKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      handleCustomSubmit()
    } else if (e.key === 'Escape') {
      setCustomOpen(false)
      setCustomValue('')
    }
  }

  useEffect(() => {
    if (customOpen && customInputRef.current) {
      customInputRef.current.focus()
    }
  }, [customOpen])

  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <span className="inline-block">
            <Select
              value={safeValue}
              open={selectOpen}
              onOpenChange={setSelectOpen}
              onValueChange={(v) => {
                if (v === '__custom__') {
                  // Close Select first, then open Popover
                  setSelectOpen(false)
                  setTimeout(() => {
                    setCustomOpen(true)
                  }, 150)
                  // Don't change workspace value when selecting custom
                  return
                } else {
                  setWorkspace(v === WORKSPACE_DEFAULT_VALUE ? '' : v)
                }
              }}
              disabled={loading}
            >
              <SelectTrigger
                className="h-8 w-36 text-sm"
                aria-label={t('header.workspace')}
              >
                <SelectValue placeholder={t('header.workspacePlaceholder')} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={WORKSPACE_DEFAULT_VALUE}>
                  {t('header.workspacePlaceholder')}
                </SelectItem>
                {options.map((w) => (
                  <SelectItem key={w} value={w}>
                    {w}
                  </SelectItem>
                ))}
                <Separator className="my-1" />
                <SelectItem value="__custom__" className="text-muted-foreground">
                  <div className="flex items-center gap-2">
                    <Plus className="h-4 w-4" />
                    {t('header.workspaceCustom', 'Custom...')}
                  </div>
                </SelectItem>
              </SelectContent>
            </Select>
            <Dialog open={customOpen} onOpenChange={setCustomOpen}>
              <DialogContent className="sm:max-w-[300px]">
                <DialogHeader>
                  <DialogTitle className="text-sm">
                    {t('header.workspaceCustomLabel', 'New Workspace')}
                  </DialogTitle>
                </DialogHeader>
                <div className="flex flex-col gap-3 py-2">
                  <Input
                    ref={customInputRef}
                    type="text"
                    value={customValue}
                    onChange={(e) => setCustomValue(e.target.value)}
                    onKeyDown={handleCustomKeyDown}
                    placeholder={t('header.workspacePlaceholder')}
                    className="h-9"
                  />
                  <div className="flex gap-2 justify-end">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setCustomOpen(false)
                        setCustomValue('')
                      }}
                    >
                      {t('common.cancel')}
                    </Button>
                    <Button
                      size="sm"
                      onClick={handleCustomSubmit}
                      disabled={!customValue.trim()}
                    >
                      {t('common.save')}
                    </Button>
                  </div>
                </div>
              </DialogContent>
            </Dialog>
          </span>
        </TooltipTrigger>
        <TooltipContent side="bottom">
          {t('header.workspaceTooltip')}
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  )
}

function WorkspaceSelectorFallback() {
  const { t } = useTranslation()
  const workspace = useSettingsStore.use.workspace()
  const setWorkspace = useSettingsStore.use.setWorkspace()
  return (
    <Input
      type="text"
      value={workspace}
      onChange={(e) => setWorkspace(e.target.value)}
      placeholder={t('header.workspacePlaceholder')}
      className="h-8 w-36 text-sm"
      aria-label={t('header.workspace')}
    />
  )
}

class WorkspaceSelectorErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false }
  static getDerivedStateFromError() {
    return { hasError: true }
  }
  componentDidCatch() {
    this.setState({ hasError: true })
  }
  render() {
    if (this.state.hasError) {
      return <WorkspaceSelectorFallback />
    }
    return this.props.children
  }
}

function WorkspaceSelector() {
  return (
    <WorkspaceSelectorErrorBoundary>
      <WorkspaceSelectorDropdown />
    </WorkspaceSelectorErrorBoundary>
  )
}

function TabsNavigation() {
  const currentTab = useSettingsStore.use.currentTab()
  const { t } = useTranslation()

  return (
    <div className="flex h-8 self-center">
      <TabsList className="h-full gap-2">
        <NavigationTab value="documents" currentTab={currentTab}>
          {t('header.documents')}
        </NavigationTab>
        <NavigationTab value="knowledge-graph" currentTab={currentTab}>
          {t('header.knowledgeGraph')}
        </NavigationTab>
        <NavigationTab value="retrieval" currentTab={currentTab}>
          {t('header.retrieval')}
        </NavigationTab>
        <NavigationTab value="api" currentTab={currentTab}>
          {t('header.api')}
        </NavigationTab>
      </TabsList>
    </div>
  )
}

export default function SiteHeader() {
  const { t } = useTranslation()
  const { isGuestMode, coreVersion, apiVersion, username, webuiTitle, webuiDescription } = useAuthStore()

  const versionDisplay = (coreVersion && apiVersion)
    ? `${coreVersion}/${apiVersion}`
    : null;

  // Check if frontend needs rebuild (apiVersion ends with warning symbol)
  const hasWarning = apiVersion?.endsWith('⚠️');
  const versionTooltip = hasWarning
    ? t('header.frontendNeedsRebuild')
    : versionDisplay ? `v${versionDisplay}` : '';

  const handleLogout = () => {
    navigationService.navigateToLogin();
  }

  return (
    <header className="border-border/40 bg-background/95 supports-[backdrop-filter]:bg-background/60 sticky top-0 z-50 flex h-10 w-full border-b px-4 backdrop-blur">
      <div className="min-w-[200px] w-auto flex items-center">
        <a href={webuiPrefix} className="flex items-center gap-2">
          <ZapIcon className="size-4 text-emerald-400" aria-hidden="true" />
          <span className="font-bold md:inline-block">{SiteInfo.name}</span>
        </a>
        {webuiTitle && (
          <div className="flex items-center">
            <span className="mx-1 text-xs text-gray-500 dark:text-gray-400">|</span>
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <span className="font-medium text-sm cursor-default">
                    {webuiTitle}
                  </span>
                </TooltipTrigger>
                {webuiDescription && (
                  <TooltipContent side="bottom">
                    {webuiDescription}
                  </TooltipContent>
                )}
              </Tooltip>
            </TooltipProvider>
          </div>
        )}
      </div>

      <div className="flex h-10 flex-1 items-center justify-center gap-4">
        <TabsNavigation />
        <WorkspaceSelector />
        {isGuestMode && (
          <div className="ml-2 self-center px-2 py-1 text-xs bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-200 rounded-md">
            {t('login.guestMode', 'Guest Mode')}
          </div>
        )}
      </div>

      <nav className="w-[200px] flex items-center justify-end">
        <div className="flex items-center gap-2">
          {versionDisplay && (
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <span className="text-xs text-gray-500 dark:text-gray-400 mr-1 cursor-default">
                    v{versionDisplay}
                  </span>
                </TooltipTrigger>
                <TooltipContent side="bottom">
                  {versionTooltip}
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          )}
          <Button variant="ghost" size="icon" side="bottom" tooltip={t('header.projectRepository')}>
            <a href={SiteInfo.github} target="_blank" rel="noopener noreferrer">
              <GithubIcon className="size-4" aria-hidden="true" />
            </a>
          </Button>
          <AppSettings />
          {!isGuestMode && (
            <Button
              variant="ghost"
              size="icon"
              side="bottom"
              tooltip={`${t('header.logout')} (${username})`}
              onClick={handleLogout}
            >
              <LogOutIcon className="size-4" aria-hidden="true" />
            </Button>
          )}
        </div>
      </nav>
    </header>
  )
}
