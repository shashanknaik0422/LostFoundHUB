import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';

export default function Home() {
  const [mode, setMode] = useState(null); // 'lost' or 'found'
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    category: '',
    location: '',
    date: '',
  });
  const [imageFile, setImageFile] = useState(null);
  const [showLoginPrompt, setShowLoginPrompt] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const navigate = useNavigate();
  const isLoggedIn = !!localStorage.getItem('token');

  const handleModeClick = (selectedMode) => {
    if (!isLoggedIn) {
      setShowLoginPrompt(true);
      return;
    }
    setMode(selectedMode);
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    // Base payload with required fields
    const payload = {
      type: mode,
      title: formData.title,
      description: formData.description,
      category: formData.category,
      location: formData.location,
      date: formData.date,
    };
    let imageUrl = '';

    if (imageUrl) {
      payload.imageUrl = imageUrl;
    }

    try {
      const token = localStorage.getItem('token');
      await axios.post('/api/items', payload, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      alert(`${mode === 'lost' ? 'Lost' : 'Found'} item submitted successfully!`);
      // Reset the form
      setMode(null);
      setFormData({ title: '', description: '', category: '', location: '', date: '' });
      setImageFile(null);
    } catch (err) {
      // Display specific validation errors from the server
      if (err.response?.data?.errors) {
        // Get the first validation error message
        const firstError = err.response.data.errors[0].msg;
        setError(firstError);
      } else {
        // Fallback for other types of errors
        setError(err.response?.data?.message || 'Failed to submit item. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };


  return (
    <div>
      <div className="container mx-auto p-4 text-center">
        <h1 className="text-3xl font-bold my-8">Welcome to Lost & Found Hub</h1>
        <p className="text-xl mb-6">Find your lost items or help others recover theirs</p>

        <div className="space-x-4 mb-8">
          <button
            onClick={() => handleModeClick('lost')}
            className="bg-red-600 hover:bg-red-700 text-white font-semibold py-2 px-4 rounded"
          >
            I Lost Something
          </button>
          <button
            onClick={() => handleModeClick('found')}
            className="bg-green-600 hover:bg-green-700 text-white font-semibold py-2 px-4 rounded"
          >
            I Found Something
          </button>
        </div>

        {showLoginPrompt && (
          <div className="bg-yellow-100 border border-yellow-400 text-yellow-700 px-4 py-3 rounded relative max-w-md mx-auto mb-6">
            <p>You must be logged in to submit a lost or found item.</p>
            <div className="mt-2 space-x-4">
              <button onClick={() => navigate('/login')} className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700">Login</button>
              <button onClick={() => navigate('/register')} className="bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700">Register</button>
              <button onClick={() => setShowLoginPrompt(false)} className="ml-4 text-gray-600 hover:text-gray-900">Cancel</button>
            </div>
          </div>
        )}

        {mode && (
          <div className="mx-auto max-w-md bg-white shadow-md rounded p-6 text-left">
            <h2 className="text-2xl font-bold mb-4">
              {mode === 'lost' ? 'Report Lost Item' : 'Report Found Item'}
            </h2>
            {error && <p className="text-red-500 mb-4">{error}</p>}
            <form onSubmit={handleSubmit}>
              <input type="text" placeholder="Item Name" value={formData.title} onChange={(e) => setFormData({ ...formData, title: e.target.value })} className="w-full p-2 mb-4 border rounded" required />
              <textarea placeholder="Description" value={formData.description} onChange={(e) => setFormData({ ...formData, description: e.target.value })} className="w-full p-2 mb-4 border rounded" rows={3} required />
              <select value={formData.category} onChange={(e) => setFormData({ ...formData, category: e.target.value })} className="w-full p-2 mb-4 border rounded" required>
                <option value="">Select Category</option>
                <option value="Electronics">Electronics</option>
                <option value="Clothing">Clothing</option>
                <option value="Documents">Documents</option>
                <option value="Accessories">Accessories</option>
                <option value="Other">Other</option>
              </select>
              <input type="text" placeholder="Location" value={formData.location} onChange={(e) => setFormData({ ...formData, location: e.target.value })} className="w-full p-2 mb-4 border rounded" required />
              <input type="date" value={formData.date} onChange={(e) => setFormData({ ...formData, date: e.target.value })} className="w-full p-2 mb-4 border rounded" required />
              <input type="file" accept="image/*" onChange={(e) => setImageFile(e.target.files[0])} className="w-full mb-4" />
              <div className="flex justify-between">
                <button type="submit" disabled={loading} className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 disabled:bg-blue-300">{loading ? 'Submitting...' : 'Submit'}</button>
                <button type="button" onClick={() => { setMode(null); setFormData({ title: '', description: '', category: '', location: '', date: '' }); setImageFile(null); }} className="bg-gray-400 text-white px-4 py-2 rounded hover:bg-gray-500">Cancel</button>
              </div>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}



