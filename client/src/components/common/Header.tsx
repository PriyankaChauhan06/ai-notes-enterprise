import { useState } from "react";
import { NavLink } from "react-router-dom";
import { LogOut } from "lucide-react";
import { getStoredUser } from "../../utils/auth-storage";
import { navItems } from "../../constants/navItems";
import { useAuth } from "../../contexts/AuthContext";
import { Button } from "../../components/common";

function Header() {
  const { name, email }: any = getStoredUser() || { name: "User", email: "" };
  const [isOpen, setIsOpen] = useState(false);
  const { logout } = useAuth();

  const handleLogout = async () => {
    await logout();
  };

  return (
    <header className="flex items-center justify-between border-b border-gray-200 bg-white py-4 pl-2 pr-5">
      <div className="flex items-center">
        {navItems.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            className={({ isActive }) =>
              `block rounded-lg p-3 transition ${
                isActive ? "text-blue-700" : "text-gray-600 hover:text-gray-900"
              }`
            }
          >
            {({ isActive }) => (
              <span className={isActive ? "text-blue-700" : "text-black"}>
                {/* 768px and below: Icon */}
                <span className="hidden max-md:inline">
                  {item.icon && <item.icon aria-hidden="true" />}
                </span>

                {/* Above 768px: Label */}
                <span className="max-md:hidden">{item.label}</span>
              </span>
            )}
          </NavLink>
        ))}
      </div>

      <div className="relative">
        {/* Profile Avatar */}
        <Button
          type="button"
          title="Open profile menu"
          variant="black"
          onClick={() => setIsOpen(!isOpen)}
          className="flex h-10 w-10 items-center justify-center rounded-full bg-gray-300 font-semibold transition"
        >
          {name?.charAt(0).toUpperCase()}
        </Button>

        {/* Dropdown */}
        {isOpen && (
          <div className="absolute right-0 top-12 z-50 w-50 rounded-xl border border-gray-300 bg-white p-2 shadow-lg">
            <div className="border-b border-gray-200 px-3 py-2">
              <p className="font-semibold text-gray-900">{name}</p>
              <p className="text-sm text-gray-500">{email}</p>
            </div>

            {/* <Button
              onClick={() => setIsOpen(false)}
              className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-gray-600 hover:bg-gray-100"
            >
              <User size={18} />
              Profile
            </Button>

            <Button
              onClick={() => setIsOpen(false)}
              className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-gray-600 hover:bg-gray-100"
            >
              <Settings size={18} />
              Settings
            </Button> */}

            <div className="my-1 border-t border-gray-200" />

            <Button
              type="button"
              title="Logout"
              variant="secondary"
              onClick={handleLogout}
              className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5"
            >
              <LogOut size={18} />
              Logout
            </Button>
          </div>
        )}
      </div>
    </header>
  );
}

export default Header;
