import React, { useEffect, useMemo, useState } from 'react';

const KEY = 'review-note-items';

const categories = [
  '전체', '생활용품', '화장품', '식품', '패션', '전자제품', '기타'
];

function cleanText(text) {
  return (text || '')
    .replace(/\s+/g, ' ')
    .replace(/\s+([,.!?])/g, '$1')
    .trim();
}

function toSentence(text, tone) {
  if (!text) return '';

  let value = cleanText(text).replace(/[.!?]+$/, '').trim();

  if (/(요|습니다|입니다|예요|이에요|해요|네요|죠)$/.test(value)) {
    return value + '.';
  }

  if (value.endsWith('다')) {
    return tone === '정중한'
      ? value.slice(0, -1) + '다고 느꼈습니다.'
      : value.slice(0, -1) + '다고 느꼈어요.';
  }

  return value + (tone === '정중한' ? '입니다.' : '예요.');
}

// AI를 사용하지 못할 때 기존 리뷰 복사 기능을 위한 기본 문장
function makeReview(review) {
  const tone = review.tone || '친근한';

  const good = toSentence(review.good, tone);
  const bad = toSentence(review.bad, tone);
  const experience = toSentence(review.experience, tone);

  const sentences = [];

  if (good) sentences.push(good);
  if (experience) sentences.push(experience);
  if (bad) sentences.push(`다만 ${bad}`);

  return sentences.join(' ');
}

function App() {
  const [reviews, setReviews] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(KEY)) || [];
    } catch {
      return [];
    }
  });

  const [page, setPage] = useState('home');
  const [keyword, setKeyword] = useState('');
  const [category, setCategory] = useState('전체');
  const [editingId, setEditingId] = useState(null);
  const [polished, setPolished] = useState(false);

  // AI 관련 상태
  const [aiReview, setAiReview] = useState('');
  const [aiLoading, setAiLoading] = useState(false);

  const emptyForm = {
    product: '',
    shop: '',
    category: '생활용품',
    rating: 5,
    good: '',
    bad: '',
    experience: '',
    tone: '친근한',
    length: '보통'
  };

  const [form, setForm] = useState({ ...emptyForm });

  useEffect(() => {
    localStorage.setItem(KEY, JSON.stringify(reviews));
  }, [reviews]);

  const update = (name, value) => {
    setForm(prev => ({ ...prev, [name]: value }));
    setPolished(false);
    setAiReview('');
  };

  const openNew = () => {
    setEditingId(null);
    setForm({ ...emptyForm });
    setPolished(false);
    setAiReview('');
    setPage('write');
  };

  const saveReview = (e) => {
    e.preventDefault();

    if (!form.product.trim()) {
      alert('제품명을 입력해 주세요.');
      return;
    }

    const oldReview = reviews.find(r => r.id === editingId);

    const item = {
      ...form,
      product: form.product.trim(),
      shop: form.shop.trim(),
      aiReview,
      id: editingId || Date.now(),
      date: oldReview?.date || new Date().toLocaleDateString('ko-KR')
    };

    if (editingId) {
      setReviews(prev =>
        prev.map(r => r.id === editingId ? item : r)
      );
    } else {
      setReviews(prev => [item, ...prev]);
    }

    setPage('list');
    setEditingId(null);
    setForm({ ...emptyForm });
    setPolished(false);
    setAiReview('');
  };

  const editReview = (review) => {
    setEditingId(review.id);

    setForm({
      product: review.product || '',
      shop: review.shop || '',
      category: review.category || '기타',
      rating: Number(review.rating) || 5,
      good: review.good || '',
      bad: review.bad || '',
      experience: review.experience || '',
      tone: review.tone || '친근한',
      length: review.length || '보통'
    });

    setAiReview(review.aiReview || '');
    setPolished(Boolean(review.aiReview));
    setPage('write');
  };

  const deleteReview = (id) => {
    if (window.confirm('이 리뷰를 삭제할까요?')) {
      setReviews(prev => prev.filter(r => r.id !== id));
    }
  };

  const copyText = async (content) => {
    if (!content.trim()) {
      alert('복사할 리뷰 내용이 없어요.');
      return;
    }

    try {
      await navigator.clipboard.writeText(content);
      alert('리뷰를 복사했어요! 쇼핑몰에 붙여넣어 보세요.');
    } catch {
      window.prompt('아래 내용을 복사해 주세요.', content);
    }
  };

  const copyReview = (review) => {
    copyText(review.aiReview || makeReview(review));
  };

  // 실제 AI 서버에 리뷰 생성을 요청
  const polishForm = async () => {
    const hasContent =
      form.good.trim() ||
      form.bad.trim() ||
      form.experience.trim();

    if (!hasContent) {
      alert('좋았던 점이나 아쉬웠던 점을 먼저 입력해 주세요.');
      return;
    }

    setAiLoading(true);
    setPolished(false);
    setAiReview('');

    try {
      const response = await fetch('/api/review', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(form)
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.error || data.detail || 'AI 리뷰 생성에 실패했습니다.'
        );
      }

      if (!data.review) {
        throw new Error('AI가 리뷰 내용을 반환하지 않았습니다.');
      }

      setAiReview(data.review);
      setPolished(true);

    } catch (error) {
      console.error('AI 리뷰 오류:', error);
      alert(
        error.message ||
        'AI 리뷰 생성 중 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.'
      );
    } finally {
      setAiLoading(false);
    }
  };

  const filtered = useMemo(() => {
    return reviews.filter(r => {
      const matchKeyword = [
        r.product,
        r.shop,
        r.good,
        r.bad,
        r.experience
      ].join(' ').toLowerCase().includes(keyword.toLowerCase());

      const matchCategory =
        category === '전체' || r.category === category;

      return matchKeyword && matchCategory;
    });
  }, [reviews, keyword, category]);

  const nav = (value) => setPage(value);

  return (
    <div className="app">
      <header className="header">
        <div className="brand" onClick={() => nav('home')}>
          <span className="brand-icon">✎</span>
          <div>
            <strong>리뷰노트</strong>
            <small>MY REVIEW NOTE</small>
          </div>
        </div>

        <button className="new-button" onClick={openNew}>
          ＋ 리뷰 작성
        </button>
      </header>

      <main>
        {page === 'home' && (
          <>
            <section className="hero">
              <span className="eyebrow">MY PERSONAL REVIEW</span>
              <h1>나의 구매 경험을<br />기록해 보세요.</h1>
              <p>
                솔직한 후기부터 작은 사용 경험까지,<br />
                나만의 리뷰를 차곡차곡 모아보세요.
              </p>
              <button className="primary" onClick={openNew}>
                첫 리뷰 작성하기 →
              </button>
            </section>

            <section className="stats">
              <div className="stat">
                <span>전체 리뷰</span>
                <strong>{reviews.length}</strong>
              </div>

              <div className="stat">
                <span>평균 별점</span>
                <strong>
                  {reviews.length
                    ? (
                      reviews.reduce(
                        (sum, r) => sum + (Number(r.rating) || 0), 0
                      ) / reviews.length
                    ).toFixed(1)
                    : '0.0'}
                  <small> / 5</small>
                </strong>
              </div>
            </section>

            <section className="section-heading">
              <div>
                <span className="eyebrow">RECENT REVIEWS</span>
                <h2>최근 작성한 리뷰</h2>
              </div>

              <button className="text-button" onClick={() => nav('list')}>
                전체 보기 →
              </button>
            </section>

            {reviews.length === 0 ? (
              <div className="empty">
                <div className="empty-icon">♡</div>
                <strong>아직 작성한 리뷰가 없어요.</strong>
                <p>첫 번째 구매 후기를 기록해 보세요.</p>
              </div>
            ) : (
              <div className="review-grid">
                {reviews.slice(0, 3).map(review => (
                  <ReviewCard
                    key={review.id}
                    review={review}
                    onEdit={editReview}
                    onDelete={deleteReview}
                    onCopy={copyReview}
                  />
                ))}
              </div>
            )}
          </>
        )}

        {page === 'write' && (
          <section className="write-page">
            <button className="back" onClick={() => nav('list')}>
              ← 돌아가기
            </button>

            <span className="eyebrow">WRITE YOUR REVIEW</span>

            <h1>{editingId ? '리뷰 수정하기' : '새 리뷰 작성'}</h1>

            <p className="subtitle">
              직접 사용한 경험을 편하게 기록해 주세요.
            </p>

            <form onSubmit={saveReview}>
              <label>제품명 *</label>
              <input
                required
                value={form.product}
                onChange={e => update('product', e.target.value)}
                placeholder="어떤 제품을 구매했나요?"
              />

              <label>구매처</label>
              <input
                value={form.shop}
                onChange={e => update('shop', e.target.value)}
                placeholder="예: 쿠팡, 네이버 쇼핑"
              />

              <label>카테고리</label>
              <select
                value={form.category}
                onChange={e => update('category', e.target.value)}
              >
                {categories.filter(c => c !== '전체').map(c => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>

              <label>만족도</label>
              <div className="stars">
                {[1, 2, 3, 4, 5].map(n => (
                  <button
                    type="button"
                    key={n}
                    className={n <= form.rating ? 'star active' : 'star'}
                    onClick={() => update('rating', n)}
                  >
                    ★
                  </button>
                ))}
              </div>

              <label>좋았던 점</label>
              <textarea
                value={form.good}
                onChange={e => update('good', e.target.value)}
                placeholder="마음에 들었던 부분을 편하게 적어주세요."
              />

              <label>아쉬웠던 점</label>
              <textarea
                value={form.bad}
                onChange={e => update('bad', e.target.value)}
                placeholder="조금 아쉬웠던 부분을 적어주세요."
              />

              <label>실제 사용 후기</label>
              <textarea
                className="large-textarea"
                value={form.experience}
                onChange={e => update('experience', e.target.value)}
                placeholder="사용하면서 느낀 점을 자유롭게 적어주세요."
              />

              <div className="preview">
                <span className="eyebrow">REVIEW EDITOR</span>
                <h3>AI 리뷰 문장 다듬기</h3>

                <label>말투 선택</label>
                <select
                  value={form.tone}
                  onChange={e => update('tone', e.target.value)}
                >
                  <option value="친근한">친근한 말투</option>
                  <option value="정중한">정중한 말투</option>
                </select>

                <label>리뷰 길이</label>
                <select
                  value={form.length}
                  onChange={e => update('length', e.target.value)}
                >
                  <option value="짧게">짧게</option>
                  <option value="보통">보통</option>
                  <option value="자세하게">자세하게</option>
                </select>

                <button
                  type="button"
                  className="primary"
                  onClick={polishForm}
                  disabled={aiLoading}
                >
                  {aiLoading ? '✨ AI가 리뷰를 작성하고 있어요...' : '✨ AI로 문장 다듬기'}
                </button>

                {aiLoading && (
                  <p>입력한 경험을 바탕으로 자연스럽게 정리하고 있어요. 잠시만 기다려 주세요.</p>
                )}

                {polished && (
                  <div className="preview">
                    <span className="eyebrow">AI REVIEW PREVIEW</span>
                    <h3>{form.product || '나의 상품 리뷰'}</h3>

                    <div className="preview-stars">
                      {'★'.repeat(form.rating)}
                    </div>

                    <p style={{ whiteSpace: 'pre-wrap' }}>
                      {aiReview}
                    </p>

                    <button
                      type="button"
                      className="primary"
                      onClick={() => copyText(aiReview)}
                    >
                      복사해서 쇼핑몰에 올리기
                    </button>
                  </div>
                )}
              </div>

              <button
                className="primary save-button"
                type="submit"
              >
                {editingId ? '수정 내용 저장하기' : '리뷰 저장하기'}
              </button>
            </form>
          </section>
        )}

        {page === 'list' && (
          <section className="list-page">
            <span className="eyebrow">MY COLLECTION</span>
            <h1>나의 리뷰</h1>

            <p className="subtitle">
              내가 기록한 구매 후기를 모아보세요.
            </p>

            <input
              className="search"
              value={keyword}
              onChange={e => setKeyword(e.target.value)}
              placeholder="제품명이나 구매처 검색하기"
            />

            <div className="category-tabs">
              {categories.map(c => (
                <button
                  key={c}
                  className={category === c ? 'tab selected' : 'tab'}
                  onClick={() => setCategory(c)}
                >
                  {c}
                </button>
              ))}
            </div>

            {filtered.length === 0 ? (
              <div className="empty">
                <div className="empty-icon">⌕</div>
                <strong>검색된 리뷰가 없어요.</strong>
                <p>새 리뷰를 작성하거나 검색어를 바꿔보세요.</p>

                <button className="primary" onClick={openNew}>
                  리뷰 작성하기
                </button>
              </div>
            ) : (
              <div className="review-grid">
                {filtered.map(review => (
                  <ReviewCard
                    key={review.id}
                    review={review}
                    onEdit={editReview}
                    onDelete={deleteReview}
                    onCopy={copyReview}
                  />
                ))}
              </div>
            )}
          </section>
        )}
      </main>

      <nav className="bottom-nav">
        <button
          className={page === 'home' ? 'nav-active' : ''}
          onClick={() => nav('home')}
        >
          ⌂<span>홈</span>
        </button>

        <button
          className={page === 'write' ? 'nav-active' : ''}
          onClick={openNew}
        >
          ＋<span>리뷰 작성</span>
        </button>

        <button
          className={page === 'list' ? 'nav-active' : ''}
          onClick={() => nav('list')}
        >
          ▤<span>내 리뷰</span>
        </button>
      </nav>
    </div>
  );
}

function ReviewCard({ review, onEdit, onDelete, onCopy }) {
  return (
    <article className="review-card">
      <div className="card-top">
        <span className="category-label">{review.category}</span>
        <span className="date">{review.date}</span>
      </div>

      <h3>{review.product}</h3>

      {review.shop && <p className="shop">{review.shop}</p>}

      <div className="card-stars">
        {'★'.repeat(Number(review.rating) || 0)}
        <span>
          {'☆'.repeat(5 - (Number(review.rating) || 0))}
        </span>
      </div>

      <div className="card-description">
        {review.experience || review.good || '작성한 리뷰입니다.'}
      </div>

      <div className="card-actions">
        <button onClick={() => onCopy(review)}>복사</button>
        <button onClick={() => onEdit(review)}>수정</button>
        <button
          className="delete"
          onClick={() => onDelete(review.id)}
        >
          삭제
        </button>
      </div>
    </article>
  );
}

export default App;
