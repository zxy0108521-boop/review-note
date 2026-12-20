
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

function polishText(text) {
  return cleanText(text).replace(/[.!?]+$/, '').trim();
}

// 입력 문장을 선택한 말투에 맞게 정리
function toSentence(text, tone) {
  if (!text) return '';

  let value = polishText(text);

  // 이미 완성된 문장은 그대로 사용
  if (/(요|습니다|입니다|예요|이에요|해요|네요|죠)$/.test(value)) {
    return value + '.';
  }

  const friendlyMap = [
    [/맛있었다$/, '맛있었어요'],
    [/좋았다$/, '좋았어요'],
    [/높았다$/, '높았어요'],
    [/많았다$/, '많았어요'],
    [/적었다$/, '적었어요'],
    [/괜찮았다$/, '괜찮았어요'],
    [/아쉬웠다$/, '아쉬웠어요'],
    [/만족했다$/, '만족했어요'],
    [/사용했다$/, '사용했어요'],
    [/구매했다$/, '구매했어요'],
    [/먹었다$/, '먹었어요'],
    [/느꼈다$/, '느꼈어요'],
    [/있었다$/, '있었어요'],
    [/없었다$/, '없었어요'],
    [/편리했다$/, '편리했어요'],
    [/불편했다$/, '불편했어요'],
    [/맛있다$/, '맛있어요'],
    [/멋있다$/, '멋있어요'],
    [/좋다$/, '좋아요'],
    [/높다$/, '높아요'],
    [/낮다$/, '낮아요'],
    [/많다$/, '많아요'],
    [/적다$/, '적어요'],
    [/크다$/, '커요'],
    [/작다$/, '작아요'],
    [/빠르다$/, '빨라요'],
    [/느리다$/, '느려요'],
    [/부드럽다$/, '부드러워요'],
    [/맵다$/, '매워요'],
    [/달다$/, '달아요'],
    [/짜다$/, '짜요'],
    [/비싸다$/, '비싸요'],
    [/싸다$/, '싸요'],
    [/편리하다$/, '편리해요'],
    [/불편하다$/, '불편해요'],
    [/풍부하다$/, '풍부해요'],
    [/하다$/, '해요']
  ];

  const formalMap = [
    [/맛있었다$/, '맛있었습니다'],
    [/좋았다$/, '좋았습니다'],
    [/높았다$/, '높았습니다'],
    [/많았다$/, '많았습니다'],
    [/적었다$/, '적었습니다'],
    [/괜찮았다$/, '괜찮았습니다'],
    [/아쉬웠다$/, '아쉬웠습니다'],
    [/만족했다$/, '만족했습니다'],
    [/사용했다$/, '사용했습니다'],
    [/구매했다$/, '구매했습니다'],
    [/먹었다$/, '먹었습니다'],
    [/느꼈다$/, '느꼈습니다'],
    [/있었다$/, '있었습니다'],
    [/없었다$/, '없었습니다'],
    [/편리했다$/, '편리했습니다'],
    [/불편했다$/, '불편했습니다'],
    [/맛있다$/, '맛있습니다'],
    [/멋있다$/, '멋있습니다'],
    [/좋다$/, '좋습니다'],
    [/높다$/, '높습니다'],
    [/낮다$/, '낮습니다'],
    [/많다$/, '많습니다'],
    [/적다$/, '적습니다'],
    [/크다$/, '큽니다'],
    [/작다$/, '작습니다'],
    [/빠르다$/, '빠릅니다'],
    [/느리다$/, '느립니다'],
    [/부드럽다$/, '부드럽습니다'],
    [/맵다$/, '맵습니다'],
    [/달다$/, '답니다'],
    [/짜다$/, '짭니다'],
    [/비싸다$/, '비쌉니다'],
    [/싸다$/, '쌉니다'],
    [/편리하다$/, '편리합니다'],
    [/불편하다$/, '불편합니다'],
    [/풍부하다$/, '풍부합니다'],
    [/하다$/, '합니다']
  ];

  const map = tone === '정중한' ? formalMap : friendlyMap;

  for (const [pattern, replacement] of map) {
    if (pattern.test(value)) {
      return value.replace(pattern, replacement) + '.';
    }
  }

  if (value.endsWith('다')) {
    return tone === '정중한'
      ? value.slice(0, -1) + '다고 느꼈습니다.'
      : value.slice(0, -1) + '다고 느꼈어요.';
  }

  return value + (tone === '정중한' ? '입니다.' : '예요.');
}

// 리뷰 문장 연결 및 길이별 구성
function makeReview(review) {
  const tone = review.tone || '친근한';
  const length = review.length || '보통';

  const good = toSentence(review.good, tone);
  const bad = toSentence(review.bad, tone);
  const experience = toSentence(review.experience, tone);

  const hasGood = Boolean(good);
  const hasBad = Boolean(bad);
  const hasExperience = Boolean(experience);

  if (!hasGood && !hasBad && !hasExperience) {
    return '';
  }

  const isFormal = tone === '정중한';

  // 짧게: 핵심만 두 문장 이내로
  if (length === '짧게') {
    const sentences = [];

    if (hasGood) sentences.push(good);

    if (hasBad) {
      sentences.push(
        isFormal ? `다만 ${bad}` : `다만 ${bad}`
      );
    }

    if (sentences.length < 2 && hasExperience) {
      sentences.push(experience);
    }

    return sentences.slice(0, 2).join(' ');
  }

  // 보통: 좋은 점 → 실제 후기 → 아쉬운 점
  if (length === '보통') {
    const sentences = [];

    if (hasGood) {
      sentences.push(good);
    }

    if (hasExperience) {
      sentences.push(
        `실제로 ${experience.charAt(0).toLowerCase()}${experience.slice(1)}`
      );
    }

    if (hasBad) {
      sentences.push(`다만 ${bad.charAt(0).toLowerCase()}${bad.slice(1)}`);
    }

    return sentences.join(' ');
  }

  // 자세하게: 내용별로 자연스러운 설명을 덧붙여 구성
  const paragraphs = [];

  if (hasGood) {
    paragraphs.push(
      isFormal
        ? `좋았던 부분은 다음과 같습니다. ${good}`
        : `좋았던 부분은 다음과 같아요. ${good}`
    );
  }

  if (hasExperience) {
    paragraphs.push(
      isFormal
        ? `실제 사용 후기를 덧붙이면, ${experience.charAt(0).toLowerCase()}${experience.slice(1)}`
        : `실제 사용 후기를 덧붙이면, ${experience.charAt(0).toLowerCase()}${experience.slice(1)}`
    );
  }

  if (hasBad) {
    paragraphs.push(
      isFormal
        ? `아쉬웠던 부분도 있습니다. ${bad}`
        : `아쉬웠던 부분도 있어요. ${bad}`
    );
  }

  return paragraphs.join('\n\n');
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
  };

  const openNew = () => {
    setEditingId(null);
    setForm({ ...emptyForm });
    setPolished(false);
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

    setPolished(false);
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
    copyText(makeReview(review));
  };

  const polishForm = () => {
    const hasContent =
      form.good.trim() ||
      form.bad.trim() ||
      form.experience.trim();

    if (!hasContent) {
      alert('좋았던 점이나 아쉬웠던 점을 먼저 입력해 주세요.');
      return;
    }

    setPolished(true);
  };

  const generatedReview = makeReview(form);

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
                <h3>리뷰 문장 다듬기</h3>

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
                >
                  ✨ 문장 다듬기
                </button>

                {polished && (
                  <div className="preview">
                    <span className="eyebrow">REVIEW PREVIEW</span>
                    <h3>{form.product || '나의 상품 리뷰'}</h3>

                    <div className="preview-stars">
                      {'★'.repeat(form.rating)}
                    </div>

                    <p style={{ whiteSpace: 'pre-wrap' }}>
                      {generatedReview}
                    </p>

                    <button
                      type="button"
                      className="primary"
                      onClick={() => copyText(generatedReview)}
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
