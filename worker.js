
function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8"
    }
  });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/api/review" && request.method === "POST") {
      try {
        if (!env.AI) {
          return json({
            error: "AI 바인딩이 설정되지 않았습니다."
          }, 503);
        }

        const body = await request.json();

        const product = String(body.product || "").slice(0, 100);
        const shop = String(body.shop || "").slice(0, 100);
        const category = String(body.category || "기타").slice(0, 30);
        const good = String(body.good || "").slice(0, 1500);
        const bad = String(body.bad || "").slice(0, 1500);
        const experience = String(body.experience || "").slice(0, 2500);

        if (!good.trim() && !bad.trim() && !experience.trim()) {
          return json({
            error: "리뷰 내용을 입력해 주세요."
          }, 400);
        }

        const tone =
          body.tone === "정중한" ? "정중한" : "친근한";

        const length = ["짧게", "보통", "자세하게"].includes(body.length)
          ? body.length
          : "보통";

        const lengthGuide = {
          "짧게": "1~2문장으로 간결하게 작성해.",
          "보통": "3~4문장으로 자연스럽게 작성해.",
          "자세하게": "5~7문장으로 자세하게 작성해."
        };

        const categoryGuide = {
          "생활용품":
            "디자인, 크기, 수납, 편리함, 실용성과 관련된 경험이 입력되어 있다면 자연스럽게 살려 줘.",

          "화장품":
            "발림성, 향, 발색, 흡수감, 피부 사용감과 관련된 경험이 입력되어 있다면 자연스럽게 살려 줘.",

          "식품":
            "맛, 식감, 향, 양, 포장과 관련된 경험이 입력되어 있다면 자연스럽게 살려 줘.",

          "패션":
            "착용감, 핏, 색상, 디자인, 소재와 관련된 경험이 입력되어 있다면 자연스럽게 살려 줘.",

          "전자제품":
            "조작감, 사용 편의성, 디자인, 크기, 기능과 관련된 경험이 입력되어 있다면 자연스럽게 살려 줘.",

          "기타":
            "제품의 종류와 사용자가 입력한 실제 경험에 맞춰 자연스럽게 작성해 줘."
        };

        const details = [
          good.trim() && `좋았던 점: ${good}`,
          experience.trim() && `실제 경험: ${experience}`,
          bad.trim() && `아쉬웠던 점: ${bad}`
        ].filter(Boolean).join("\n");

        const result = await env.AI.run(
          "@cf/zai-org/glm-4.7-flash",
          {
            messages: [
              {
                role: "system",
                content:
                  "너는 한국 쇼핑몰에서 실제 구매자가 작성한 듯한 자연스러운 리뷰를 만드는 전문 작가야. " +

                  "사용자가 직접 입력한 경험만 사용해야 해. " +
                  "입력하지 않은 사용 기간, 성능, 효과, 재질, 내구성, 배송 상태, " +
                  "가족 반응, 재구매 의사 등을 절대 지어내지 마. " +

                  "제품 카테고리에 맞는 리뷰 스타일을 적용하되, " +
                  "카테고리에 어울린다는 이유만으로 새로운 사실을 추가하지 마. " +
                  "제품명만으로 확인할 수 없는 기능이나 특징도 추측하지 마. " +

                  "광고 문구처럼 과장하지 말고 실제 구매자가 자신의 경험을 편하게 이야기하듯 작성해. " +
                  "매번 똑같은 시작 문장이나 마무리 문장을 반복하지 마. " +
                  "'전반적으로 만족합니다', '너무 좋아요', '추천합니다' 같은 " +
                  "상투적인 표현을 불필요하게 반복하지 마. " +

                  "좋았던 점과 아쉬웠던 점이 함께 있으면 자연스럽게 연결해. " +
                  "아쉬운 점을 임의로 삭제하거나 긍정적인 내용으로 바꾸지 마. " +
                  "입력 내용이 짧다면 의미를 유지하면서 자연스럽게 정리하고, " +
                  "자세하게 작성하더라도 없는 경험을 추가하지 마. " +

                  "친근한 말투와 정중한 말투를 정확히 구분해. " +
                  "문장 구조와 표현을 다양하게 사용해 사람이 쓴 글처럼 자연스럽게 작성해. " +
                  "제목, 해설, 작성 팁 없이 리뷰 본문만 출력해."
              },
              {
                role: "user",
                content:
                  `말투: ${tone}\n` +
                  `분량: ${lengthGuide[length]}\n` +
                  `제품명: ${product}\n` +
                  `구매처: ${shop}\n` +
                  `카테고리: ${category}\n` +
                  `카테고리별 작성 방향: ${categoryGuide[category] || categoryGuide["기타"]}\n` +
                  `별점: ${Number(body.rating) || 5}점\n\n` +
                  `실제 작성 정보:\n${details}\n\n` +
                  "위 정보만 이용해서 자연스러운 리뷰 본문을 작성해 줘."
              }
            ],
            max_completion_tokens: 1500,
            temperature: 0.7,
            chat_template_kwargs: {
              enable_thinking: false
            }
          }
        );

        const message = result?.choices?.[0]?.message;

        let review = "";

        if (typeof message?.content === "string") {
          review = message.content.trim();
        }

        if (!review && typeof result?.response === "string") {
          review = result.response.trim();
        }

        if (!review && typeof result?.result?.response === "string") {
          review = result.result.response.trim();
        }

        if (!review) {
          return json({
            error: "AI 응답 내용 확인 필요: " +
              JSON.stringify({
                resultKeys: Object.keys(result || {}),
                choicesLength: Array.isArray(result?.choices)
                  ? result.choices.length
                  : null,
                finishReason: result?.choices?.[0]?.finish_reason || null,
                messageKeys: Object.keys(message || {}),
                contentType: typeof message?.content,
                usage: result?.usage || null
              })
          }, 502);
        }

        return json({ review });

      } catch (error) {
        return json({
          error: "AI 리뷰 생성 중 오류가 발생했습니다: " +
            String(error.message || error)
        }, 500);
      }
    }

    if (url.pathname.startsWith("/api/")) {
      return json({
        error: "요청 주소를 확인해 주세요."
      }, 404);
    }

    return env.ASSETS.fetch(request);
  }
};
