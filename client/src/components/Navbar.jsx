import { Link, useNavigate } from 'react-router-dom';

export default function Navbar() {
  const navigate = useNavigate();
  const token = localStorage.getItem('token');

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('userId'); 

    navigate('/login');
  };

  return (
    <nav className="bg-blue-600 p-4 text-white shadow-md">
      <div className="container mx-auto flex justify-between items-center">
        <Link to="/" className="font-bold text-xl hover:text-blue-200 transition-colors">
          Lost & Found Hub
        </Link>

        <div className="space-x-4 flex items-center">
          {!token ? (
            
            <>
              <Link to="/login" className="px-3 py-2 rounded-md text-sm font-medium hover:bg-blue-700 transition-colors">Login</Link>
              <Link to="/register" className="px-3 py-2 rounded-md text-sm font-medium hover:bg-blue-700 transition-colors">Register</Link>
            </>
          ) : (
            
            <>
              <Link to="/dashboard" className="px-3 py-2 rounded-md text-sm font-medium hover:bg-blue-700 transition-colors">Dashboard</Link>
              
              {/* "My Posts" dropdown has been removed */}

              <button
                onClick={handleLogout}
                className="bg-red-500 hover:bg-red-600 text-white px-3 py-2 rounded-md text-sm font-medium transition-colors"
              >
                Logout
              </button>
            </>
          )}
        </div>
      </div>
    </nav>
  );
}
