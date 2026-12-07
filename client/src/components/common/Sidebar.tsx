import { NavLink } from "react-router-dom";
import AInoteLogo from "../../assets/AInote-logo.svg";
import { navItems } from "../../constants/navItems";

function Sidebar() {
  return (
    <aside className="hidden shrink-0 border-r border-gray-200 bg-white lg:block">
      <div className="p-3 border-b border-gray-200">
        <img src={AInoteLogo} alt="NoteMind" className="h-14 w-auto" />
      </div>

      <nav className="p-3">
        {navItems.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            title={item.label}
            className={({ isActive }) =>
              `block rounded-lg px-4 py-3 text-sm font-medium transition ${
                isActive
                  ? "bg-blue-50 text-blue-700"
                  : "text-gray-600 hover:bg-gray-100 hover:text-gray-900"
              }`
            }
          >
            {item.icon && <item.icon aria-hidden="true" />}
          </NavLink>
        ))}
      </nav>
    </aside>
  );
}

export default Sidebar;
