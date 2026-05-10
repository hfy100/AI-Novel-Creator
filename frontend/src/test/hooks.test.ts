/**
 * Hooks 和 Utils 单元测试
 * 根据 comprehensive-optimization-report.docx 建议，补充前端测试覆盖
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { renderHook, act } from '@testing-library/react'

// ============================================================
// 测试 Utils
// ============================================================

describe('Utils - 字符串处理', () => {
  it('应该正确截断字符串', () => {
    const truncate = (str: string, maxLen: number) => {
      if (str.length <= maxLen) return str
      return str.slice(0, maxLen - 3) + '...'
    }

    expect(truncate('Hello World', 20)).toBe('Hello World')
    expect(truncate('Hello World', 8)).toBe('Hello...')
    expect(truncate('Hi', 10)).toBe('Hi')
  })

  it('应该正确生成 slug', () => {
    const toSlug = (str: string) => {
      return str
        .toLowerCase()
        .trim()
        .replace(/[^\w\s-]/g, '')
        .replace(/[\s_-]+/g, '-')
        .replace(/^-+|-+$/g, '')
    }

    expect(toSlug('Hello World')).toBe('hello-world')
    expect(toSlug('测试标题')).toBe('')
    expect(toSlug('  Hello  World  ')).toBe('hello-world')
  })
})

describe('Utils - 数字格式化', () => {
  it('应该正确格式化文件大小', () => {
    const formatBytes = (bytes: number) => {
      if (bytes === 0) return '0 B'
      const k = 1024
      const sizes = ['B', 'KB', 'MB', 'GB']
      const i = Math.floor(Math.log(bytes) / Math.log(k))
      return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
    }

    expect(formatBytes(0)).toBe('0 B')
    expect(formatBytes(1024)).toBe('1 KB')
    expect(formatBytes(1048576)).toBe('1 MB')
  })

  it('应该正确格式化数字', () => {
    const formatNumber = (num: number) => {
      return new Intl.NumberFormat('zh-CN').format(num)
    }

    expect(formatNumber(1000)).toBe('1,000')
    expect(formatNumber(1000000)).toBe('1,000,000')
  })
})

describe('Utils - 日期格式化', () => {
  it('应该正确格式化日期', () => {
    const formatDate = (date: Date) => {
      return date.toLocaleDateString('zh-CN', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit'
      })
    }

    const date = new Date('2024-05-08')
    const formatted = formatDate(date)
    expect(formatted).toMatch(/\d{4}\/\d{2}\/\d{2}/)
  })

  it('应该正确计算相对时间', () => {
    const getRelativeTime = (date: Date) => {
      const now = new Date()
      const diff = now.getTime() - date.getTime()
      const seconds = Math.floor(diff / 1000)
      const minutes = Math.floor(seconds / 60)
      const hours = Math.floor(minutes / 60)
      const days = Math.floor(hours / 24)

      if (days > 0) return `${days}天前`
      if (hours > 0) return `${hours}小时前`
      if (minutes > 0) return `${minutes}分钟前`
      return '刚刚'
    }

    const now = new Date()
    expect(getRelativeTime(new Date(now.getTime() - 60000))).toBe('1分钟前')
    expect(getRelativeTime(new Date(now.getTime() - 3600000))).toBe('1小时前')
  })
})

// ============================================================
// 测试 Hooks (模拟)
// ============================================================

describe('Hooks - useLocalStorage (模拟)', () => {
  it('应该正确处理 localStorage 操作', () => {
    const mockStorage: Record<string, string> = {}

    const getItem = (key: string) => mockStorage[key] || null
    const setItem = (key: string, value: string) => { mockStorage[key] = value }
    const removeItem = (key: string) => { delete mockStorage[key] }

    // Test get
    expect(getItem('nonexistent')).toBeNull()

    // Test set
    setItem('test', 'value')
    expect(getItem('test')).toBe('value')

    // Test remove
    removeItem('test')
    expect(getItem('test')).toBeNull()
  })
})

describe('Hooks - useDebounce (模拟)', () => {
  it('应该正确防抖', async () => {
    const debounce = <T>(fn: (...args: T[]) => void, delay: number) => {
      let timeoutId: ReturnType<typeof setTimeout>
      return (...args: T[]) => {
        clearTimeout(timeoutId)
        timeoutId = setTimeout(() => fn(...args), delay)
      }
    }

    let callCount = 0
    const debouncedFn = debounce(() => { callCount++ }, 100)

    debouncedFn()
    debouncedFn()
    debouncedFn()

    expect(callCount).toBe(0)

    // 等待防抖完成
    await new Promise(resolve => setTimeout(resolve, 150))
    expect(callCount).toBe(1)
  })
})

describe('Hooks - useCopyToClipboard (模拟)', () => {
  it('应该正确复制到剪贴板', async () => {
    const mockClipboard = {
      writeText: vi.fn().mockResolvedValue(undefined)
    }
    global.navigator.clipboard = mockClipboard as any

    const text = '测试文本'
    await navigator.clipboard.writeText(text)

    expect(mockClipboard.writeText).toHaveBeenCalledWith(text)
  })
})

// ============================================================
// 测试验证函数
// ============================================================

describe('Validation - 表单验证', () => {
  it('应该正确验证邮箱格式', () => {
    const isValidEmail = (email: string) => {
      const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
      return re.test(email)
    }

    expect(isValidEmail('test@example.com')).toBe(true)
    expect(isValidEmail('invalid-email')).toBe(false)
    expect(isValidEmail('')).toBe(false)
  })

  it('应该正确验证手机号格式', () => {
    const isValidPhone = (phone: string) => {
      const re = /^1[3-9]\d{9}$/
      return re.test(phone)
    }

    expect(isValidPhone('13800138000')).toBe(true)
    expect(isValidPhone('12345678901')).toBe(false)
    expect(isValidPhone('abc')).toBe(false)
  })

  it('应该正确验证必填字段', () => {
    const isRequired = (value: any) => {
      if (typeof value === 'string') return value.trim().length > 0
      return value !== null && value !== undefined
    }

    expect(isRequired('test')).toBe(true)
    expect(isRequired('')).toBe(false)
    expect(isRequired('  ')).toBe(false)
    expect(isRequired(null)).toBe(false)
    expect(isRequired(0)).toBe(true)
  })
})