import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios'; 

const FiRefreshCw = (props) => (
  <svg stroke="currentColor" fill="none" strokeWidth="2" viewBox="0 0 24 24" strokeLinecap="round" strokeLinejoin="round" height="1em" width="1em" xmlns="http://www.w3.org/2000/svg" {...props}>
    <polyline points="23 4 23 10 17 10"></polyline>
    <polyline points="1 20 1 14 7 14"></polyline>
    <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"></path>
  </svg>
);

const FiPlus = (props) => (
  <svg stroke="currentColor" fill="none" strokeWidth="2" viewBox="0 0 24 24" strokeLinecap="round" strokeLinejoin="round" height="1em" width="1em" xmlns="http://www.w3.org/2000/svg" {...props}>
    <line x1="12" y1="5" x2="12" y2="19"></line>
    <line x1="5" y1="12" x2="19" y2="12"></line>
  </svg>
);

export default function Dashboard() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [contactLoading, setContactLoading] = useState(null);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 10,
    totalPages: 1,
    status: 'open'
  });
  const navigate = useNavigate();

  const fetchItems = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const token = localStorage.getItem('token');
      const response = await axios.get('/api/items/my-items', {
        headers: { Authorization: `Bearer ${token}` },
        params: {
          page: pagination.page,
          limit: pagination.limit,
          status: pagination.status
        }
      });   
      setItems(response.data.items || []);
      setPagination(prev => ({
        ...prev,
        totalPages: response.data.pagination?.totalPages || 1
      }));
    } catch (err) {
      let errorMessage = 'Failed to load items. Please try again later.';
      if (err.response?.status === 401) {
        errorMessage = 'Session expired. Please login again.';
        setTimeout(() => navigate('/login'), 2000);
      } else if (err.response?.data?.message) {
        errorMessage = err.response.data.message;
      }
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchItems();
  }, [pagination.page, pagination.status]);

  const handleContactClick = async (matchedItem) => {
    try {
      const matchedItemId = matchedItem._id;
      setContactLoading(matchedItemId);
      const token = localStorage.getItem('token');
      const response = await axios.post('/api/chat/start', 
        { itemId: matchedItemId }, 
        { headers: { Authorization: `Bearer ${token}` } }
      );
      navigate(`/chat/${response.data.chatId}`);
    } catch (err) {
      console.error('Chat creation failed:', err);
      alert(`Error starting chat: ${err.response?.data?.message || 'A server error occurred.'}`);
    } finally {
      setContactLoading(null);
    }
  };

  const handleStatusChange = (status) => {
    setPagination(prev => ({ ...prev, status, page: 1 }));
  };

  const handlePageChange = (newPage) => {
    setPagination(prev => ({ ...prev, page: newPage }));
  };

  const renderItemCard = (item) => (
    <div
      key={item._id}
      className={`relative border p-4 rounded-lg shadow-md transition duration-300 hover:shadow-lg ${
        item.matched ? 'border-green-500 bg-green-50' : 'border-gray-200'
      }`}
    >
      {item.matched && (
        <span className="absolute top-2 right-2 bg-green-500 text-white text-xs font-semibold px-2 py-1 rounded-full">
          ✔ Matched
        </span>
      )}
      
      {item.image && (
        <div className="mb-3 h-40 overflow-hidden rounded">
          <img 
            src={item.image} 
            alt={item.title}
            className="w-full h-full object-cover"
            onError={(e) => { e.target.src = 'https://placehold.co/600x400?text=No+Image'; }}
          />
        </div>
      )}

      <h3 className="font-bold text-lg">{item.title}</h3>
      <p className="text-sm text-gray-500 italic mb-1">
        {item.type === 'lost' ? 'Lost Item' : 'Found Item'} • {item.category}
      </p>
      <p className="text-gray-600 mb-2 line-clamp-3">{item.description}</p>
      <div className="text-sm space-y-1">
        <p className="text-gray-500"><strong>Location:</strong> {item.location}</p>
        <p className="text-gray-500">
          <strong>Date:</strong> {new Date(item.date).toLocaleDateString()}
        </p>
      </div>

      {/* --- FIX: Removed the "Edit Item" button --- */}
      {/* Now, only the "Contact" button will show for matched items */}
      {item.matched && (
        <button
          onClick={() => handleContactClick(item.matchedWith)}
          disabled={contactLoading === item.matchedWith?._id}
          className={`mt-3 bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-md w-full transition ${
            contactLoading === item.matchedWith?._id ? 'opacity-70' : ''
          }`}
        >
          {contactLoading === item.matchedWith?._id ? 'Loading...' : (item.type === 'lost' ? 'Contact Finder' : 'Contact Owner')}
        </button>
      )}
    </div>
  );

  const renderSection = (title, icon, filteredItems) => (
    <section className="mb-10">
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-xl font-semibold flex items-center">
          <span className="mr-2">{icon}</span> {title}
        </h3>
        <div className="flex space-x-2">
          <select value={pagination.status} onChange={(e) => handleStatusChange(e.target.value)} className="border rounded px-2 py-1 text-sm" disabled={loading}>
            <option value="open">Open</option>
            <option value="matched">Matched</option>
            <option value="resolved">Resolved</option>
          </select>
          <button onClick={fetchItems} className="p-1 text-gray-500 hover:text-gray-700" disabled={loading} aria-label="Refresh">
            <FiRefreshCw className={`${loading ? 'animate-spin' : ''}`} />
          </button>
          <button onClick={() => navigate('/')} className="flex items-center bg-green-600 hover:bg-green-700 text-white px-3 py-1 rounded text-sm">
            <FiPlus className="mr-1" /> New
          </button>
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center py-8"><div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-blue-500"></div></div>
      ) : error ? (
        <div className="bg-red-50 border border-red-200 text-red-600 p-4 rounded">
          {error} <button onClick={fetchItems} className="ml-2 bg-red-100 hover:bg-red-200 px-3 py-1 rounded text-sm">Retry</button>
        </div>
      ) : filteredItems.length > 0 ? (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredItems.map(renderItemCard)}
          </div>
          {pagination.totalPages > 1 && (
            <div className="flex justify-center mt-6 space-x-2">
              <button onClick={() => handlePageChange(Math.max(1, pagination.page - 1))} disabled={pagination.page === 1 || loading} className="px-3 py-1 border rounded disabled:opacity-50">Previous</button>
              <span className="px-3 py-1">Page {pagination.page} of {pagination.totalPages}</span>
              <button onClick={() => handlePageChange(Math.min(pagination.totalPages, pagination.page + 1))} disabled={pagination.page >= pagination.totalPages || loading} className="px-3 py-1 border rounded disabled:opacity-50">Next</button>
            </div>
          )}
        </>
      ) : (
        <div className="bg-gray-50 border border-gray-200 text-gray-500 p-4 rounded">
          No {pagination.status} items found.
        </div>
      )}
    </section>
  );

  return (
    <div className="container mx-auto p-4 max-w-7xl">
      <h2 className="text-2xl font-bold mb-6">My Dashboard</h2>
      
      {renderSection("My Lost Items", "🔍", items.filter(item => item.type === 'lost'))}
      {renderSection("My Found Items", "🎒", items.filter(item => item.type === 'found'))}
    </div>
  );
}




