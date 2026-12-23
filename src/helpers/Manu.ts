import { isCashierOnly, parseRoles } from '@/assets/data/route-roles'
import { HORIZONTAL_MENU_ITEM, MENU_ITEMS } from '../assets/data/menu-items'
import { MenuItemType } from '../types/menu'

/** Menu utile à cette personne : l'API refuse de toute façon le reste. */
export const getMenuItems = (userRoles: unknown): MenuItemType[] => {
  const roles = parseRoles(userRoles)
  if (isCashierOnly(userRoles)) return MENU_ITEMS.filter((item) => item.roles?.includes('cashier'))
  return MENU_ITEMS.filter((item) => !item.roles?.length || item.roles.some((r) => roles.includes(r)))
}
export const getHorizontalMenuItems = (): MenuItemType[] => {
  return HORIZONTAL_MENU_ITEM
}

export const findAllParent = (menuItems: MenuItemType[], menuItem: MenuItemType): string[] => {
  let parents: string[] = []
  const parent = findMenuItem(menuItems, menuItem.parentKey)
  if (parent) {
    parents.push(parent.key)
    if (parent.parentKey) {
      parents = [...parents, ...findAllParent(menuItems, parent)]
    }
  }
  return parents
}

export const getMenuItemFromURL = (items: MenuItemType | MenuItemType[], url: string): MenuItemType | undefined => {
  if (items instanceof Array) {
    for (const item of items) {
      const foundItem = getMenuItemFromURL(item, url)
      if (foundItem) {
        return foundItem
      }
    }
  } else {
    if (items.url == url) return items
    if (items.children != null) {
      for (const item of items.children) {
        if (item.url == url) return item
      }
    }
  }
}

/** Page de détail (« /transactions/42 ») : c'est la rubrique du menu qui reste active. */
export const getMenuItemForPath = (items: MenuItemType[], path: string): MenuItemType | undefined =>
  getMenuItemFromURL(items, path) ?? items.find((item) => item.url && path.startsWith(item.url + '/'))

export const findMenuItem = (menuItems: MenuItemType[] | undefined, menuItemKey: MenuItemType['key'] | undefined): MenuItemType | null => {
  if (menuItems && menuItemKey) {
    for (const item of menuItems) {
      if (item.key === menuItemKey) {
        return item
      }
      const found = findMenuItem(item.children, menuItemKey)
      if (found) return found
    }
  }
  return null
}
