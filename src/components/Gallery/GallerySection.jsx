import { useState, useRef, useCallback } from 'react';
import { useAdmin } from '../../context/AdminContext';
import { useResponsive } from '../../hooks/useResponsive';

const CATS = [
  { id:'all',             label:'All' },
  { id:'college-visit',   label:'🎓 College Visits' },
  { id:'student-project', label:'🔬 Student Projects' },
];

const GallerySection = () => {
  const { gallery, isAdmin, addGalleryItem, removeGalleryItem, loading } = useAdmin();
  const { isMobile, isSmall, px, py } = useResponsive();

  const [active,     setActive]     = useState('all');
  const [lightbox,   setLightbox]   = useState(null);
  const [showUpload, setShowUpload] = useState(false);
  const [form,       setForm]       = useState({ category:'college-visit', title:'', img:'' });
  const [previewImg, setPreviewImg] = useState('');
  const [dragOver,   setDragOver]   = useState(false);
  const [saving,     setSaving]     = useState(false);
  const [imageFile,  setImageFile]  = useState(null);
  const fileRef = useRef();

  const filtered = active === 'all' ? gallery : gallery.filter(g => g.category === active);

  const handleImageFile = useCallback((file) => {
    if (!file || !file.type.startsWith('image/')) return;
    setImageFile(file);
    setPreviewImg(URL.createObjectURL(file));
    setForm(f => ({ ...f, img: file.name }));
  }, []);

  const handleDrop = useCallback((e) => {
    e.preventDefault(); setDragOver(false);
    handleImageFile(e.dataTransfer.files[0]);
  }, [handleImageFile]);

  const handleAdd = async () => {
    if (!form.title) { alert('Please enter a title'); return; }
    if (!imageFile && !form.img.startsWith('http')) {
      alert('Please select an image file or paste a valid image URL');
      return;
    }
    setSaving(true);
    try {
      await addGalleryItem(
        {
          category: form.category,
          title: form.title,
          img: imageFile ? '' : form.img,
          date: new Date().toISOString().slice(0,10)
        },
        imageFile
      );
      setForm({ category:'college-visit', title:'', img:'' });
      setPreviewImg(''); setImageFile(null); setShowUpload(false);
    } catch (e) {
      alert('Failed to save: ' + e.message);
    } finally { setSaving(false); }
  };

  const prev = () => setLightbox(i => (i-1+filtered.length)%filtered.length);
  const next = () => setLightbox(i => (i+1)%filtered.length);

  return (
    <section style={{ padding:`${py} ${px}`, background:'#f8f7f4' }}>

      {/* Header */}
      <div style={{
        display:'flex',
        alignItems: isMobile ? 'flex-start' : 'flex-end',
        flexDirection: isMobile ? 'column' : 'row',
        justifyContent:'space-between',
        marginBottom: isMobile ? 24 : 44,
        gap:16
      }}>
        <div>
          <div className="section-label">Gallery</div>
          <h2 className="section-title">Campus Visits &amp; Student Achievements</h2>
        </div>
        <div style={{ display:'flex', gap:8, flexWrap:'wrap', alignItems:'center', width: isMobile ? '100%' : 'auto' }}>
          {CATS.map(c => (
            <button key={c.id} onClick={() => setActive(c.id)} style={{
              padding: isMobile ? '7px 14px' : '8px 18px', borderRadius:999,
              border: active===c.id ? 'none' : '1.5px solid #e5e4e0',
              background: active===c.id ? 'linear-gradient(135deg,#e8b84b,#fcd34d)' : '#fff',
              color: active===c.id ? '#050d1a' : '#6b7280',
              fontWeight: active===c.id ? 700 : 500,
              fontSize: isSmall ? 11 : 13,
              cursor:'pointer', fontFamily:'Outfit, sans-serif',
              flexShrink: 0,
            }}>{c.label}</button>
          ))}
          {isAdmin && (
            <button onClick={() => setShowUpload(!showUpload)} style={{
              padding: isMobile ? '7px 14px' : '8px 20px', borderRadius:999,
              background: showUpload ? '#dc2626' : '#050d1a',
              color:'#e8b84b', border:'none', fontWeight:600,
              fontSize: isSmall ? 11 : 13,
              cursor:'pointer', fontFamily:'Outfit, sans-serif',
              marginLeft:'auto',
            }}>
              {showUpload ? '✕ Close' : '+ Upload Photo'}
            </button>
          )}
        </div>
      </div>

      {/* Upload Panel */}
      {isAdmin && showUpload && (
        <div style={{ background:'#fff', border:'1px solid #e5e4e0', borderRadius:20, padding: isMobile ? '20px 16px' : '32px', marginBottom:36, boxShadow:'0 4px 24px rgba(0,0,0,0.06)' }}>
          <h4 style={{ fontFamily:'Cormorant Garamond, serif', fontSize:'1.3rem', marginBottom:20, color:'#050d1a' }}>Upload Gallery Photo</h4>
          <div className="upload-grid" style={{ display:'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 1.5fr', gap: isMobile ? 20 : 28, alignItems:'start' }}>

            {/* Image selector */}
            <div>
              <label style={{ fontSize:11, fontWeight:600, color:'#374151', textTransform:'uppercase', letterSpacing:'0.08em', display:'block', marginBottom:8 }}>Photo *</label>
              <div
                onDragOver={e => { e.preventDefault(); setDragOver(true); }}
                onDragLeave={() => setDragOver(false)}
                onDrop={handleDrop}
                onClick={() => fileRef.current?.click()}
                style={{ border:`2px dashed ${dragOver?'#e8b84b':'#d1d5db'}`, borderRadius:14, padding:'20px', textAlign:'center', background:dragOver?'#fffbeb':'#f8f7f4', cursor:'pointer', minHeight:140, display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', gap:8 }}>
                {previewImg
                  ? <img src={previewImg} alt="preview" style={{ width:'100%', maxHeight:120, objectFit:'cover', borderRadius:10 }} />
                  : <>
                      <div style={{ fontSize:36 }}>🖼️</div>
                      <div style={{ fontSize:13, color:'#6b7280', fontFamily:'Outfit, sans-serif' }}>Drag &amp; drop or click to browse</div>
                      <div style={{ fontSize:11, color:'#9ca3af' }}>JPG, PNG, WEBP · Max 10MB</div>
                    </>
                }
              </div>
              <button type="button" onClick={() => fileRef.current?.click()}
                style={{ width:'100%', marginTop:10, padding:'10px', borderRadius:10, background:'#050d1a', color:'#e8b84b', border:'none', cursor:'pointer', fontWeight:600, fontSize:13, fontFamily:'Outfit, sans-serif' }}>
                📁 Browse from Computer
              </button>
              <input ref={fileRef} type="file" accept="image/*" style={{ display:'none' }} onChange={e => handleImageFile(e.target.files[0])} />

              <div style={{ display:'flex', alignItems:'center', gap:8, margin:'12px 0 8px' }}>
                <div style={{ flex:1, height:1, background:'#e5e4e0' }} />
                <span style={{ fontSize:11, color:'#9ca3af' }}>OR paste URL</span>
                <div style={{ flex:1, height:1, background:'#e5e4e0' }} />
              </div>
              <input className="form-input" placeholder="https://images.unsplash.com/..."
                value={imageFile ? '' : form.img}
                onChange={e => { setForm(f => ({ ...f, img:e.target.value })); setPreviewImg(e.target.value); setImageFile(null); }} />
            </div>

            {/* Metadata */}
            <div style={{ display:'flex', flexDirection:'column', gap:14 }}>
              <div>
                <label style={{ fontSize:11, fontWeight:600, color:'#374151', textTransform:'uppercase', letterSpacing:'0.08em', display:'block', marginBottom:6 }}>Category</label>
                <select className="form-input" style={{ cursor:'pointer' }} value={form.category} onChange={e => setForm(f => ({ ...f, category:e.target.value }))}>
                  <option value="college-visit">College Visit</option>
                  <option value="student-project">Student Project</option>
                </select>
              </div>
              <div>
                <label style={{ fontSize:11, fontWeight:600, color:'#374151', textTransform:'uppercase', letterSpacing:'0.08em', display:'block', marginBottom:6 }}>Title / Caption *</label>
                <input className="form-input" placeholder="e.g. VNIT Lab Tour — March 2025" value={form.title} onChange={e => setForm(f => ({ ...f, title:e.target.value }))} />
              </div>

              {previewImg && (
                <div style={{ border:'1px solid #e5e4e0', borderRadius:12, overflow:'hidden' }}>
                  <img src={previewImg} alt="preview" style={{ width:'100%', height:140, objectFit:'cover' }} />
                  <div style={{ padding:'10px 14px', background:'#f8f7f4' }}>
                    <div style={{ fontSize:12, fontWeight:600, color:'#374151' }}>{form.title||'Untitled'}</div>
                    <div style={{ fontSize:11, color:'#9ca3af', marginTop:2 }}>Preview — will be saved to database</div>
                  </div>
                </div>
              )}

              <div style={{ background:'#f0fdf4', border:'1px solid #bbf7d0', borderRadius:10, padding:'10px 14px', fontSize:12, color:'#166534' }}>
                ✅ Image uploads to Cloudinary → persists permanently after logout
              </div>

              <div style={{ display:'flex', gap:10, marginTop:'auto' }}>
                <button onClick={handleAdd} disabled={saving || !form.title} style={{
                  flex:1, padding:'12px', borderRadius:10,
                  background: form.title && (imageFile || form.img) ? 'linear-gradient(135deg,#050d1a,#0a1628)' : '#e5e4e0',
                  color: form.title && (imageFile || form.img) ? '#e8b84b' : '#9ca3af',
                  border:'none', cursor: form.title ? 'pointer' : 'not-allowed',
                  fontWeight:700, fontSize:14, fontFamily:'Outfit, sans-serif'
                }}>
                  {saving ? '⏳ Uploading...' : '✅ Add to Gallery'}
                </button>
                <button onClick={() => { setForm({category:'college-visit',title:'',img:''}); setPreviewImg(''); setImageFile(null); setShowUpload(false); }}
                  style={{ padding:'12px 16px', borderRadius:10, background:'#f1f0ed', color:'#6b7280', border:'none', cursor:'pointer', fontWeight:500, fontSize:14, fontFamily:'Outfit, sans-serif' }}>
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {loading && gallery.length === 0 && (
        <div style={{ textAlign:'center', padding:'40px 0', color:'#9ca3af' }}>Loading gallery...</div>
      )}

      {/* Gallery Grid */}
      <div className="gallery-grid" style={{
        display:'grid',
        gridTemplateColumns: isSmall
          ? 'repeat(auto-fill,minmax(140px,1fr))'
          : isMobile
          ? 'repeat(auto-fill,minmax(160px,1fr))'
          : 'repeat(auto-fill,minmax(280px,1fr))',
        gap: isMobile ? 10 : 18
      }}>
        {filtered.map((item, idx) => (
          <div key={item.id} className="card animate-scale-in"
            style={{ position:'relative', cursor:'pointer', overflow:'hidden', animationDelay:`${(idx%8)*0.06}s` }}
            onClick={() => setLightbox(idx)}>
            <div style={{ position:'relative', paddingBottom:'65%', overflow:'hidden' }}>
              <img src={item.img} alt={item.title}
                style={{ position:'absolute', inset:0, width:'100%', height:'100%', objectFit:'cover', transition:'transform 0.5s' }}
                onMouseEnter={e => { if (!isMobile) e.currentTarget.style.transform='scale(1.07)'; }}
                onMouseLeave={e => { e.currentTarget.style.transform='none'; }} />
              <div style={{ position:'absolute', inset:0, background:'linear-gradient(to top,rgba(5,13,26,0.75) 0%,transparent 50%)' }} />
              {!isMobile && (
                <div style={{ position:'absolute', bottom:8, right:10, background:'rgba(0,0,0,0.6)', color:'#fff', fontSize:10, padding:'3px 8px', borderRadius:6 }}>
                  Click to enlarge
                </div>
              )}
              <div style={{ position:'absolute', top:8, left:8 }}>
                <span style={{
                  background: item.category==='college-visit' ? '#2563eb' : '#059669',
                  color:'#fff', fontSize: isMobile ? 9 : 10,
                  fontWeight:700, padding:'2px 8px', borderRadius:999, textTransform:'uppercase'
                }}>
                  {item.category==='college-visit' ? 'College' : 'Project'}
                </span>
              </div>
            </div>
            <div style={{ padding: isMobile ? '10px 12px' : '14px 18px', display:'flex', justifyContent:'space-between', alignItems:'center' }}>
              <div style={{ minWidth:0 }}>
                <div style={{ fontWeight:600, fontSize: isMobile ? 12 : 14, color:'#0a1628', overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{item.title}</div>
                <div style={{ fontSize: isMobile ? 10 : 11.5, color:'#9ca3af', marginTop:2 }}>{item.date}</div>
              </div>
              {isAdmin && (
                <button onClick={e => { e.stopPropagation(); removeGalleryItem(item.id); }}
                  style={{ background:'none', border:'none', cursor:'pointer', color:'#dc2626', fontSize:14, padding:'4px', borderRadius:6, flexShrink:0 }}
                  onMouseEnter={e => e.currentTarget.style.background='#fee2e2'}
                  onMouseLeave={e => e.currentTarget.style.background='none'}>🗑</button>
              )}
            </div>
          </div>
        ))}
      </div>

      {filtered.length === 0 && !loading && (
        <div style={{ textAlign:'center', padding:'60px 0', color:'#9ca3af' }}>
          <div style={{ fontSize:48, marginBottom:12 }}>🖼️</div>
          <p style={{ fontFamily:'Outfit, sans-serif' }}>No images yet. {isAdmin ? 'Upload some above!' : 'Check back soon.'}</p>
        </div>
      )}

      {/* Lightbox */}
      {lightbox !== null && filtered[lightbox] && (
        <div style={{ position:'fixed', inset:0, zIndex:2000, background:'rgba(5,13,26,0.98)', display:'flex', alignItems:'center', justifyContent:'center' }}
          onClick={() => setLightbox(null)}>
          <button onClick={e => { e.stopPropagation(); prev(); }} style={{ position:'absolute', left: isMobile ? 8 : 24, background:'rgba(255,255,255,0.1)', border:'none', color:'#fff', width: isMobile ? 40 : 52, height: isMobile ? 40 : 52, borderRadius:'50%', fontSize: isMobile ? 20 : 24, cursor:'pointer' }}>‹</button>
          <div onClick={e => e.stopPropagation()} style={{ maxWidth: isMobile ? '95vw' : '85vw', maxHeight:'88vh', display:'flex', flexDirection:'column', alignItems:'center', gap:12 }}>
            <img src={filtered[lightbox].img} alt={filtered[lightbox].title}
              style={{ maxWidth:'100%', maxHeight: isMobile ? '75vh' : '80vh', objectFit:'contain', borderRadius:12, boxShadow:'0 0 60px rgba(0,0,0,0.6)' }} />
            <div style={{ textAlign:'center', color:'#fff', fontSize: isMobile ? 14 : 16, fontWeight:600, fontFamily:'Outfit, sans-serif' }}>
              {filtered[lightbox].title}
              <span style={{ color:'#e8b84b', marginLeft:12, fontSize:12 }}>{lightbox+1} / {filtered.length}</span>
            </div>
          </div>
          <button onClick={e => { e.stopPropagation(); next(); }} style={{ position:'absolute', right: isMobile ? 8 : 24, background:'rgba(255,255,255,0.1)', border:'none', color:'#fff', width: isMobile ? 40 : 52, height: isMobile ? 40 : 52, borderRadius:'50%', fontSize: isMobile ? 20 : 24, cursor:'pointer' }}>›</button>
          <button onClick={() => setLightbox(null)} style={{ position:'absolute', top:16, right:16, background:'rgba(255,255,255,0.15)', border:'none', color:'#fff', width:40, height:40, borderRadius:'50%', fontSize:18, cursor:'pointer' }}>✕</button>
        </div>
      )}
    </section>
  );
};

export default GallerySection;
