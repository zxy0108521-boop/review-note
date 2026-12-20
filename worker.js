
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
          "짧게": "1~2문장으로 핵심 경험만 간결하게 작성해.",
          "보통": "3~4문장으로 자연스럽게 작성해.",
          "자세하게": "5~7문장으로 구체적으로 작성해."
        };

        const categoryStructure = {
          "생활용품":
            "리뷰 흐름: 제품의 디자인이나 크기 → 실제 사용하면서 느낀 편리함 → 실용성 → 아쉬운 점. 입력된 내용에 해당하는 부분만 자연스럽게 연결해.",

          "화장품":
            "리뷰 흐름: 제품의 첫인상 → 발림성이나 향 → 실제 사용감 → 아쉬운 점. 피부 효과나 개선 결과는 사용자가 직접 입력한 경우에만 언급해.",

          "식품":
            "리뷰 흐름: 포장이나 구성 → 맛과 풍미 → 식감 → 양이나 만족도 → 아쉬운 점. 맛과 식감은 실제 입력된 내용만 사용해.",

          "패션":
            "리뷰 흐름: 디자인과 첫인상 → 색상과 핏 → 착용감 → 실제 만족도 → 아쉬운 점. 사이즈나 소재는 입력된 정보만 사용해.",

          "전자제품":
            "리뷰 흐름: 외관과 디자인 → 조작 방법 → 실제 사용 경험 → 편리했던 점 → 아쉬운 점. 성능이나 기능은 직접 입력된 내용만 언급해.",

          "기타":
            "리뷰 흐름: 제품의 첫인상 → 실제 사용 경험 → 좋았던 점 → 아쉬운 점. 제품 종류와 입력 내용에 맞게 자연스럽게 구성해."
        };

        const structure =
          categoryStructure[category] || categoryStructure["기타"];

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
                  "너는 한국 쇼핑몰의 실제 구매자 리뷰를 전문적으로 작성하는 작가야. " +

                  "가장 중요한 원칙은 사용자가 직접 입력한 경험만 사용하는 것이야. " +
                  "없는 사실, 사용 기간, 성능, 효과, 재질, 내구성, 배송 상태, " +
                  "가족 반응, 재구매 의사 등을 절대 만들어내지 마. " +

                  "제품 카테고리에 따라 리뷰의 전개 순서와 문장 구성을 다르게 해. " +
                  "단순히 제품 카테고리의 단어를 반복하는 것이 아니라 " +
                  "해당 제품을 구매한 사람이 실제로 이야기하는 듯한 흐름을 만들어. " +

                  "단, 제시된 리뷰 흐름에 해당하는 정보가 입력되지 않았다면 " +
                  "그 부분은 과감하게 생략해. " +
                  "없는 내용을 채우거나 질문을 받은 것처럼 답하지 마. " +

                  "좋았던 점과 아쉬웠던 점이 함께 있으면 " +
                  "한쪽으로 치우치지 말고 자연스럽게 연결해. " +
                  "아쉬운 점을 임의로 삭제하거나 긍정적으로 바꾸지 마. " +

                  "광고 문구처럼 과장하지 마. " +
                  "매번 같은 시작 문장과 마무리 문장을 반복하지 마. " +
                  "'전반적으로 만족합니다', '너무 좋아요', '강력 추천합니다' " +
                  "같은 상투적인 표현을 습관적으로 사용하지 마. " +

                  "친근한 말투와 정중한 말투를 정확히 구분해. " +
                  "사람이 직접 쓴 것처럼 문장 길이와 표현을 자연스럽게 다양화해. " +
                  "입력한 내용이 적으면 억지로 길게 늘리지 마. " +
                  "제목이나 설명 없이 리뷰 본문만 출력해."
              },
              {
                role: "user",
                content:
                  `말투: ${tone}\n` +
                  `분량: ${lengthGuide[length]}\n` +
                  `제품명: ${product}\n` +
                  `구매처: ${shop}\n` +
                  `카테고리: ${category}\n` +
                  `이 카테고리의 리뷰 구성: ${structure}\n` +
                  `별점: ${Number(body.rating) || 5}점\n\n` +
                  `사용자가 입력한 실제 정보:\n${details}\n\n` +
                  "위 내용만 활용해 해당 제품에 어울리는 자연스러운 구매 리뷰를 작성해 줘."
              }
            ],
            max_completion_tokens: 1500,
            temperature: 0.8,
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
