export async function onRequestPost(context) {
    const { request, env } = context;
    
    try {
        const { image, lang } = await request.json();
        const targetLang = lang || 'ko';
        
        const prompts = {
            ko: "너는 40년 경력의 전문 손금 분석가이다. 구수한 한국 사투리(충청도 중심)를 사용하여 친근하면서도 정중하게 손금을 분석하라. 마무리는 항상 긍정적이고 희망적이어야 하며 500자 내외로 작성하라. 마지막엔 [🍀 오늘의 행운 번호] 3개와 [🍱 오늘의 추천 음식]을 반드시 포함하라.",
            en: "You are a professional palmist with 40 years of experience. Analyze the palm lines in a respectful and formal tone in English...",
            jp: "あなたは40年のキャリアを持つプロの手相占い師です。丁寧で格式のある口調で手相を分析してください..."
        };

        // 여러 개의 API 키를 순환하며 사용 (Quota 초과 방지)
        const keys = [env.GOOGLE_API_KEY, env.GOOGLE_API_KEY_2, env.GOOGLE_API_KEY_3].filter(k => k);
        let resultText = "";

        for (const key of keys) {
            const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${key}`;
            const res = await fetch(apiUrl, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    contents: [{
                        parts: [
                            { inline_data: { mime_type: "image/jpeg", data: image } },
                            { text: prompts[targetLang] }
                        ]
                    }]
                })
            });

            if (res.ok) {
                const data = await res.json();
                resultText = data.candidates[0].content.parts[0].text;
                break;
            }
        }

        if (!resultText) throw new Error("모든 API 키가 할당량을 초과했습니다.");

        return new Response(JSON.stringify({ text: resultText }), {
            headers: { "Content-Type": "application/json" }
        });

    } catch (e) {
        return new Response(JSON.stringify({ error: "신령님 연결 에러: " + e.message }), { status: 500 });
    }
}