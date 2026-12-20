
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
          "짧게":
            "약 3문장으로 작성해. 지금 입력된 핵심 경험만 자연스럽게 정리하고 군더더기를 넣지 마.",

          "보통":
            "3~4문장으로 작성해. 좋았던 점과 실제 사용 경험을 자연스럽게 연결하고, 아쉬운 점이 있다면 부드럽게 이어 줘.",

          "자세하게":
            "5~7문장으로 작성해. 문장 수를 채우려고 내용을 반복하지 말고, 하나의 완성된 후기처럼 처음부터 끝까지 자연스럽게 이어 줘. 각 문장은 앞 문장의 내용을 발전시키거나 새로운 실제 경험을 설명해야 해."
        };

        const categoryStructure = {
          "생활용품":
            "디자인이나 크기 → 실제 사용 경험 → 편리했던 점 → 아쉬운 점 순으로 구성하되 입력된 정보만 활용해.",

          "화장품":
            "첫인상 → 발림성이나 향 → 실제 사용감 → 아쉬운 점 순으로 구성하되 입력된 정보만 활용해.",

          "식품":
            "포장이나 구성 → 맛과 풍미 → 식감 → 양이나 만족도 순으로 구성하되 입력된 정보만 활용해.",

          "패션":
            "디자인과 첫인상 → 색상과 핏 → 착용감 → 만족도 순으로 구성하되 입력된 정보만 활용해.",

          "전자제품":
            "외관과 디자인 → 조작 방법 → 실제 사용 경험 → 편리했던 점 → 아쉬운 점 순으로 구성하되 입력된 정보만 활용해.",

          "기타":
            "제품의 첫인상 → 실제 사용 경험 → 좋았던 점 → 아쉬운 점 순으로 구성하되 입력된 정보만 활용해."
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
                  "너는 한국 쇼핑몰에서 실제 구매자가 작성한 듯한 자연스러운 리뷰를 만드는 전문 작가야. " +

                  "사용자가 직접 입력한 경험만 사용해. " +
                  "입력하지 않은 사용 기간, 성능, 효과, 재질, 내구성, 배송 상태, " +
                  "가족 반응, 재구매 의사 등을 절대 만들어내지 마. " +

                  "제품 카테고리에 맞게 리뷰의 흐름을 구성하되 " +
                  "입력되지 않은 항목은 생략해. " +

                  "특히 자세한 리뷰는 문장들을 단순히 나열하지 마. " +
                  "첫 문장에서 제품에 대한 실제 느낌을 자연스럽게 시작하고, " +
                  "다음 문장에서는 사용자가 입력한 경험을 이어서 설명해. " +
                  "좋았던 점과 사용 경험이 서로 연결되도록 작성하고, " +
                  "아쉬운 점이 있다면 '다만', '한 가지 아쉬운 점은' 등의 표현을 " +
                  "문맥에 맞게 사용해 자연스럽게 이어 줘. " +
                  "마지막 문장은 앞의 내용을 정리하되 억지로 추천하거나 " +
                  "새로운 만족 이유를 만들어내지 마. " +

                  "문장마다 같은 내용을 반복하지 마. " +
                  "분량을 늘리기 위해 의미 없는 감상이나 수식어를 추가하지 마. " +
                  "문장 사이의 연결이 어색하다면 문장 순서를 조정해. " +

                  "광고 문구처럼 과장하지 말고 실제 구매자가 편하게 이야기하듯 작성해. " +
                  "상투적인 시작 문장과 마무리 문장을 반복하지 마. " +
                  "친근한 말투와 정중한 말투를 정확하게 구분해. " +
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
                  `카테고리별 리뷰 흐름: ${structure}\n` +
                  `별점: ${Number(body.rating) || 5}점\n\n` +
                  `사용자가 입력한 실제 정보:\n${details}\n\n` +
                  "위 정보만 활용해 자연스럽고 읽기 편한 구매 리뷰를 작성해 줘."
              }
            ],
            max_completion_tokens: 1500,
            temperature: 0.65,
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
