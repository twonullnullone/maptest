
document.addEventListener("DOMContentLoaded", () => {

    const supabaseClient = window.spb;

    if (!supabaseClient) {
        console.error("Supabase не найден!");
        return;
    }

    const verifySection = document.getElementById("verifySection");
    const otpInput = document.getElementById("otpCode");
    const verifyButton = document.getElementById("verifyButton");
    const verifyMessage = document.getElementById("verifyMessage");

    if (!verifySection || !otpInput || !verifyButton || !verifyMessage) {
        console.error("Элементы подтверждения не найдены!");
        return;
    }

    const email = sessionStorage.getItem("registerEmail");

    if (!email) {
        verifyMessage.textContent = "Email не найден. Повторите регистрацию.";
        return;
    }

    verifySection.style.display = "block";

    verifyButton.addEventListener("click", async () => {

        const otpCode = otpInput.value.trim();

        if (!/^\d{6}$/.test(otpCode)) {
            verifyMessage.textContent = "Введите 6 цифр.";
            return;
        }

        verifyButton.disabled = true;
        verifyButton.textContent = "Проверка...";

        try {

            const { data, error } =
                await supabaseClient.auth.verifyOtp({
                    email: email,
                    token: otpCode,
                    type: "signup"
                });

            if (error) throw error;

            verifyMessage.textContent = "Email успешно подтверждён!";

            verifyMessage.style.color = "#4ade80";

            sessionStorage.removeItem("registerEmail");

            setTimeout(() => {
                window.location.href = "index.html";
            }, 1200);

        } catch (error) {

            console.error("VERIFY ERROR:", error);

            verifyMessage.textContent =
                "Неверный или просроченный код.";

        } finally {

            verifyButton.disabled = false;
            verifyButton.textContent = "Подтвердить Email";

        }

    });

});
