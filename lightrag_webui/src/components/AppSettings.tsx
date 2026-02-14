import { useState, useCallback, useEffect, useRef } from 'react'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/Popover'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/Dialog'
import Button from '@/components/ui/Button'
import Input from '@/components/ui/Input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/Select'
import Separator from '@/components/ui/Separator'
import { useSettingsStore } from '@/stores/settings'
import { PaletteIcon, Plus } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { cn } from '@/lib/utils'
import { getWorkspaces } from '@/api/lightrag'

interface AppSettingsProps {
  className?: string
}

export default function AppSettings({ className }: AppSettingsProps) {
  const [opened, setOpened] = useState<boolean>(false)
  const { t } = useTranslation()

  const language = useSettingsStore.use.language()
  const setLanguage = useSettingsStore.use.setLanguage()

  const theme = useSettingsStore.use.theme()
  const setTheme = useSettingsStore.use.setTheme()

  const workspace = useSettingsStore.use.workspace()
  const setWorkspace = useSettingsStore.use.setWorkspace()
  const [workspaceList, setWorkspaceList] = useState<string[]>([])
  const [customOpen, setCustomOpen] = useState(false)
  const [customValue, setCustomValue] = useState('')
  const [selectOpen, setSelectOpen] = useState(false)
  const customInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (opened) {
      getWorkspaces()
        .then((res) => setWorkspaceList(res.workspaces ?? []))
        .catch(() => setWorkspaceList([]))
    }
  }, [opened])

  useEffect(() => {
    if (customOpen && customInputRef.current) {
      customInputRef.current.focus()
    }
  }, [customOpen])

  const workspaceOptions = workspaceList.filter((w) => w !== '')
  if (workspace && !workspaceOptions.includes(workspace)) {
    workspaceOptions.unshift(workspace)
  }
  const workspaceDisplayValue = workspace || '__default__'
  const workspaceSafeValue =
    workspaceDisplayValue === '__default__' ||
    workspaceOptions.includes(workspaceDisplayValue)
      ? workspaceDisplayValue
      : '__default__'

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

  const handleLanguageChange = useCallback((value: string) => {
    setLanguage(value as 'en' | 'zh' | 'fr' | 'ar' | 'zh_TW' | 'ru' | 'ja' | 'de' | 'uk' | 'ko')
  }, [setLanguage])

  const handleThemeChange = useCallback((value: string) => {
    setTheme(value as 'light' | 'dark' | 'system')
  }, [setTheme])

  return (
    <Popover open={opened} onOpenChange={setOpened}>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon" className={cn('h-9 w-9', className)}>
          <PaletteIcon className="h-5 w-5" />
        </Button>
      </PopoverTrigger>
      <PopoverContent side="bottom" align="end" className="w-56">
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <label className="text-sm font-medium">{t('settings.workspace')}</label>
            <div className="relative">
              <Select
                value={workspaceSafeValue}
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
                    setWorkspace(v === '__default__' ? '' : v)
                  }
                }}
              >
                <SelectTrigger className="h-9">
                  <SelectValue placeholder={t('header.workspacePlaceholder')} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__default__">
                    {t('header.workspacePlaceholder')}
                  </SelectItem>
                  {workspaceOptions.map((w) => (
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
            </div>
          </div>
          <div className="flex flex-col gap-2">
            <label className="text-sm font-medium">{t('settings.language')}</label>
            <Select value={language} onValueChange={handleLanguageChange}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="en">English</SelectItem>
                <SelectItem value="zh">中文</SelectItem>
                <SelectItem value="fr">Français</SelectItem>
                <SelectItem value="ar">العربية</SelectItem>
                <SelectItem value="zh_TW">繁體中文</SelectItem>
                <SelectItem value="ru">Русский</SelectItem>
                <SelectItem value="ja">日本語</SelectItem>
                <SelectItem value="de">Deutsch</SelectItem>
                <SelectItem value="uk">Українська</SelectItem>
                <SelectItem value="ko">한국어</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="flex flex-col gap-2">
            <label className="text-sm font-medium">{t('settings.theme')}</label>
            <Select value={theme} onValueChange={handleThemeChange}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="light">{t('settings.light')}</SelectItem>
                <SelectItem value="dark">{t('settings.dark')}</SelectItem>
                <SelectItem value="system">{t('settings.system')}</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  )
}
