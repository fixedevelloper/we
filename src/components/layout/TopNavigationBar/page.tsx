import LogoBox from '@/components/LogoBox'
import LeftSideBarToggle from './components/LeftSideBarToggle'
import Notifications from './components/Notifications'
import ProfileDropdown from './components/ProfileDropdown'
import ThemeModeToggle from './components/ThemeModeToggle'

const TopNavigationBar = () => {
  return (
    <header className="app-topbar">
      <div className="page-container topbar-menu">
        <div className="d-flex align-items-center gap-2">
          <LogoBox />
          <LeftSideBarToggle />
        </div>
        <div className="d-flex align-items-center gap-2">
          <Notifications />
          <ThemeModeToggle />
          <ProfileDropdown />
        </div>
      </div>
    </header>
  )
}

export default TopNavigationBar
