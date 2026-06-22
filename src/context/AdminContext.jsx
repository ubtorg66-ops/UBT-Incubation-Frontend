// =============================================================================
// src/context/AdminContext.jsx
//
// PRODUCTION FIXES:
//  1. addProject() no longer re-uploads image — it receives a plain object
//     where img is ALREADY a Cloudinary URL (uploaded by OnlineProjectsSection)
//  2. fetchAll() correctly reads res.data from the ApiResponse wrapper
//  3. uploadToCloud() helper retained for Gallery & Alumni which still need it
//  4. All API calls throw on failure so callers can show proper error messages
// =============================================================================

import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import {
  authApi, galleryApi, projectsApi, updatesApi,
  alumniApi, uploadImage,
} from '../services/api';

const AdminContext = createContext(null);
export const useAdmin = () => useContext(AdminContext);

// ── Seed data shown when backend is offline ───────────────────────────────────
const SEED_GALLERY = [
  {
    id: 1, category: 'college-visit', title: 'IIT Nagpur Campus Visit',
    img: 'https://images.unsplash.com/photo-1562774053-701939374585?w=600',
    date: '2024-03-15',
  },
  {
    id: 2, category: 'student-project', title: 'AI Attendance System',
    img: 'https://images.unsplash.com/photo-1531482615713-2afd69097998?w=600',
    date: '2024-03-01',
  },
];

const SEED_PROJECTS = [
  {
    id: 1, title: 'Smart Parking System', domain: 'IoT', level: 'BE/BTech',
    img: 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=600',
    desc: 'IoT-based parking system.', tech: ['Arduino', 'Firebase'],
    duration: '4 months', date: '2024-03',
  },
];

const SEED_UPDATES = [
  {
    id: 1, type: 'announcement', title: 'New PhD Batch — April 2025',
    content: 'Enroll now for our upcoming PhD guidance batch starting April 15.',
    date: '2025-03-28', pinned: true,
  },
  {
    id: 2, type: 'achievement', title: '50 Scopus Publications!',
    content: 'UBT TECHNOLOGY announces 50 Scopus-indexed publications in Q1 2025.',
    date: '2025-03-20', pinned: false,
  },
];

const SEED_ALUMNI = [
  {
    id: 1, name: 'Dr. Priya Sharma', batch: '2022', degree: 'PhD — Computer Science',
    institution: 'IIT Bombay', currentRole: 'Assistant Professor, VNIT Nagpur',
    achievement: 'Published 5 Scopus Q1 papers.',
    img: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=500',
    category: 'faculty', linkedIn: '#',
  },
  {
    id: 2, name: 'Rahul Mishra', batch: '2023', degree: 'MTech — AI & Data Science',
    institution: 'IIT Bombay', currentRole: 'Senior Data Scientist, TCS Research',
    achievement: 'IEEE Best Paper Award ICML 2023.',
    img: 'https://images.unsplash.com/photo-1560250097-0b93528c311a?w=500',
    category: 'industry', linkedIn: '#',
  },
];

const today = () => new Date().toISOString().slice(0, 10);
const month = () => new Date().toISOString().slice(0, 7);

// ── Provider ──────────────────────────────────────────────────────────────────
export const AdminProvider = ({ children }) => {
  const [isAdmin,       setIsAdmin]       = useState(false);
  const [gallery,       setGallery]       = useState([]);
  const [projects,      setProjects]      = useState([]);
  const [updates,       setUpdates]       = useState([]);
  const [alumni,        setAlumni]        = useState([]);
  const [loading,       setLoading]       = useState(true);
  const [backendOnline, setBackendOnline] = useState(false);

  // ── Verify persisted session on mount ────────────────────────────────────
  useEffect(() => {
    if (authApi.isLoggedIn()) {
      authApi.verify()
        .then(() => setIsAdmin(true))
        .catch(() => { authApi.logout(); setIsAdmin(false); });
    }
  }, []);

  // ── Load all public data ──────────────────────────────────────────────────
  const fetchAll = useCallback(async () => {
    setLoading(true);
    try {
      const [gRes, pRes, uRes, aRes] = await Promise.allSettled([
        galleryApi.getAll(),
        projectsApi.getAll(),
        updatesApi.getAll(),
        alumniApi.getAll(),
      ]);

      const online = gRes.status === 'fulfilled';
      setBackendOnline(online);

      if (!online) {
        console.warn('⚠️ Backend offline — using seed data.');
        setGallery(SEED_GALLERY);
        setProjects(SEED_PROJECTS);
        setUpdates(SEED_UPDATES);
        setAlumni(SEED_ALUMNI);
        return;
      }

      // Each API call returns the full ApiResponse: { success, message, data }
      // We read .data which is the actual array/object from the backend
      if (gRes.status === 'fulfilled') setGallery(gRes.value?.data ?? []);
      if (pRes.status === 'fulfilled') setProjects(pRes.value?.data ?? []);
      if (uRes.status === 'fulfilled') setUpdates(uRes.value?.data ?? []);
      if (aRes.status === 'fulfilled') setAlumni(aRes.value?.data ?? []);

      console.log('✅ Backend connected — data loaded from database.');
    } catch (err) {
      console.warn('⚠️ Unexpected error in fetchAll:', err.message);
      setBackendOnline(false);
      setGallery(SEED_GALLERY);
      setProjects(SEED_PROJECTS);
      setUpdates(SEED_UPDATES);
      setAlumni(SEED_ALUMNI);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  // ── Auth ──────────────────────────────────────────────────────────────────
  const login = async (password) => {
    try {
      await authApi.login(password);
      setIsAdmin(true);
      return true;
    } catch {
      return false;
    }
  };

  const logout = () => {
    authApi.logout();
    setIsAdmin(false);
    fetchAll(); // Re-fetch to ensure public view is correct
  };

  // ── Image upload helper (for Gallery & Alumni which upload in context) ────
  // Projects upload via OnlineProjectsSection BEFORE calling addProject(),
  // so addProject() receives an already-uploaded Cloudinary URL.
  const uploadToCloud = async (file) => {
    if (!file) return '';

    // Already a remote URL — use as-is
    if (typeof file === 'string' && file.startsWith('http')) return file;

    if (file instanceof File) {
      try {
        return await uploadImage(file); // Uses /upload/image via api.js
      } catch (e) {
        console.warn('Cloud upload failed, using base64 fallback:', e.message);
        return new Promise((resolve) => {
          const reader = new FileReader();
          reader.onload = (ev) => resolve(ev.target.result);
          reader.readAsDataURL(file);
        });
      }
    }

    return file; // Already base64 string
  };

  // ── Gallery ───────────────────────────────────────────────────────────────
  const addGalleryItem = async (item, imageFile) => {
    let imgUrl = item.img || '';

    if (imageFile instanceof File) {
      imgUrl = await uploadToCloud(imageFile);
    }
    if (!imgUrl) {
      throw new Error('Image upload failed — no URL returned.');
    }

    const payload = { ...item, img: imgUrl, date: item.date || today() };

    if (backendOnline) {
      const res = await galleryApi.add(payload);
      setGallery(prev => [res.data, ...prev]);
    } else {
      setGallery(prev => [{ ...payload, id: Date.now() }, ...prev]);
    }
  };

  const removeGalleryItem = async (id) => {
    if (backendOnline) await galleryApi.remove(id);
    setGallery(prev => prev.filter(g => g.id !== id));
  };

  // ── Projects ──────────────────────────────────────────────────────────────
  // IMPORTANT: proj.img must ALREADY be a Cloudinary URL here.
  // The image is uploaded in OnlineProjectsSection before this is called.
  // This function does NOT re-upload — it just saves the project to the DB.
  const addProject = async (proj) => {
    const payload = {
      title:    proj.title,
      domain:   proj.domain   || '',
      level:    proj.level    || 'BE/BTech',
      img:      proj.img      || '',   // already a Cloudinary URL
      desc:     proj.desc     || '',   // matches ProjectRequest.desc field
      tech:     Array.isArray(proj.tech) ? proj.tech : [],
      duration: proj.duration || '',
      date:     proj.date     || month(),
    };

    if (backendOnline) {
      // projectsApi.add() calls POST /projects with JSON body
      // The backend ProjectServiceImpl maps desc → entity.description
      const res = await projectsApi.add(payload);
      // res is the full ApiResponse: { success, message, data: ProjectResponse }
      setProjects(prev => [res.data, ...prev]);
    } else {
      // Offline fallback — local state only (will NOT persist after refresh)
      setProjects(prev => [{ ...payload, id: Date.now() }, ...prev]);
    }
  };

  const removeProject = async (id) => {
    if (backendOnline) await projectsApi.remove(id);
    setProjects(prev => prev.filter(p => p.id !== id));
  };

  // ── Updates ───────────────────────────────────────────────────────────────
  const addUpdate = async (upd) => {
    const payload = { ...upd, date: upd.date || today(), pinned: upd.pinned ?? false };

    if (backendOnline) {
      const res = await updatesApi.add(payload);
      setUpdates(prev => [res.data, ...prev]);
    } else {
      setUpdates(prev => [{ ...payload, id: Date.now() }, ...prev]);
    }
  };

  const removeUpdate = async (id) => {
    if (backendOnline) await updatesApi.remove(id);
    setUpdates(prev => prev.filter(u => u.id !== id));
  };

  const togglePin = async (id) => {
    if (backendOnline) {
      try {
        const res = await updatesApi.togglePin(id);
        setUpdates(prev => prev.map(u => u.id === id ? res.data : u));
      } catch {
        setUpdates(prev => prev.map(u => u.id === id ? { ...u, pinned: !u.pinned } : u));
      }
    } else {
      setUpdates(prev => prev.map(u => u.id === id ? { ...u, pinned: !u.pinned } : u));
    }
  };

  // ── Alumni ────────────────────────────────────────────────────────────────
  const addAlumni = async (data, imageFile) => {
    let imgUrl = data.img || '';
    if (imageFile instanceof File) imgUrl = await uploadToCloud(imageFile);

    const payload = { ...data, img: imgUrl };

    if (backendOnline) {
      const res = await alumniApi.add(payload);
      setAlumni(prev => [res.data, ...prev]);
    } else {
      setAlumni(prev => [{ ...payload, id: Date.now() }, ...prev]);
    }
  };

  const updateAlumni = async (id, data, imageFile) => {
    let imgUrl = data.img || '';
    if (imageFile instanceof File) imgUrl = await uploadToCloud(imageFile);

    const payload = { ...data, img: imgUrl };

    if (backendOnline) {
      const res = await alumniApi.update(id, payload);
      setAlumni(prev => prev.map(a => a.id === id ? res.data : a));
    } else {
      setAlumni(prev => prev.map(a => a.id === id ? { ...a, ...payload } : a));
    }
  };

  const removeAlumni = async (id) => {
    if (backendOnline) await alumniApi.remove(id);
    setAlumni(prev => prev.filter(a => a.id !== id));
  };

  // ── Context value ─────────────────────────────────────────────────────────
  return (
    <AdminContext.Provider value={{
      isAdmin, login, logout, loading, backendOnline,
      gallery,  addGalleryItem, removeGalleryItem,
      projects, addProject,     removeProject,
      updates,  addUpdate,      removeUpdate,  togglePin,
      alumni,   addAlumni,      updateAlumni,  removeAlumni,
      refetch: fetchAll,
    }}>
      {children}
    </AdminContext.Provider>
  );
};
