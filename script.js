window.onload = function () {
    const rating = document.getElementById('rating');
    if (rating) {
        rating.oninput = function () {
            document.getElementById('rating-out').value = rating.value;
        };
    }

    const dialog = document.getElementById('about-dialog');
    if (dialog) {
        document.getElementById('open-dialog').onclick = () => dialog.showModal();
        document.getElementById('close-dialog').onclick = () => dialog.close();
    }

    const chat = document.getElementById('chat-form');
    if (!chat) return;

    const messages = document.getElementById('messages');
    const input = document.getElementById('message');
    const record = document.getElementById('record');
    const cancel = document.getElementById('cancel');
    const status = document.getElementById('status');

    const answers = [
        [/адрес|таллинск|где находится|где учишься|как добраться/, ['Я учусь в МИЭМ на Таллинской, 34. Карта чуть ниже.', 'Мой корпус в Строгине, Москва, ул. Таллинская, 34.']],
        [/марафон|бег|бежал/, ['Я пробежал пять марафонов!', 'Один из моих последних забегов — Московский марафон.']],
        [/работ|аналитик|банк/, ['Работаю продуктовым аналитиком в Т-Банке.', 'Занимаюсь аналитикой продаж для среднего и крупного бизнеса.']],
        [/python|sql|питон/, ['На Python я анализирую данные, а на SQL пишу запросы.', 'Использую и SQL, и Python. А ты с чего начинал?']],
        [/поступ/, ['Я поступил в 2023 году.', 'На вкладке «Поступление в НИУ ВШЭ» я собрал информацию для абитуриентов.']],
        [/миэм|вшэ|вышк|учеб|учиш|курс|учус/, ['Учусь на четвёртом курсе МИЭМ.', 'Я на прикладной математике в Вышке, группа БПМ231.']],
        [/музык|песн|слуша/, ['Мне нравится Maybe Baby.', 'Из любимых треков — «Биониклы».']],
        [/привет|здравств|добрый день/, ['Привет! Как дела?', 'Привет! О чём хочешь поговорить?']],
        [/пока|спасибо/, ['До встречи!', 'Рад был пообщаться!']]
    ];

    function addMessage(content, mine) {
        const p = document.createElement('p');
        if (mine) p.className = 'mine';
        p.append(content);
        messages.append(p);
        messages.scrollTop = messages.scrollHeight;
    }

    chat.onsubmit = function (event) {
        event.preventDefault();
        const text = input.value.trim();
        if (!text) return;
        addMessage(text, true);
        input.value = '';
        input.focus();

        const question = text.toLowerCase().replaceAll('ё', 'е');
        const topic = answers.find(item => item[0].test(question));
        const variants = topic ? topic[1] : ['Можешь уточнить вопрос?', 'Спроси меня про МИЭМ, музыку или бег.'];
        const reply = variants[Math.floor(Math.random() * variants.length)];
        setTimeout(() => addMessage(reply, false), 600);
    };

    let recorder;
    let send;
    let timer;

    function reset() {
        clearInterval(timer);
        record.disabled = false;
        record.textContent = 'Записать голосовое';
        cancel.hidden = true;
        status.textContent = '';
    }

    function stop(shouldSend) {
        send = shouldSend;
        record.disabled = true;
        cancel.hidden = true;
        if (recorder.state === 'recording') recorder.stop();
    }

    cancel.onclick = () => stop(false);
    record.onclick = async function () {
        if (recorder && recorder.state === 'recording') {
            stop(true);
            return;
        }
        if (!navigator.mediaDevices || !window.MediaRecorder) {
            status.textContent = 'Для записи нужен браузер с поддержкой микрофона и HTTPS.';
            return;
        }

        record.disabled = true;
        status.textContent = 'Разреши доступ к микрофону в браузере.';
        let stream;
        try {
            stream = await navigator.mediaDevices.getUserMedia({audio: true});
            recorder = new MediaRecorder(stream);
            const parts = [];
            send = false;
            recorder.ondataavailable = function (event) {
                if (event.data.size) parts.push(event.data);
            };
            recorder.onstop = function () {
                stream.getTracks().forEach(track => track.stop());
                reset();
                if (!send) return;
                if (!parts.length) {
                    status.textContent = 'Запись пустая. Попробуй ещё раз.';
                    return;
                }
                const audio = document.createElement('audio');
                audio.controls = true;
                const file = new Blob(parts, {type: recorder.mimeType});
                audio.src = URL.createObjectURL(file);
                addMessage(audio, true);
            };
            recorder.start();
            record.disabled = false;
            record.textContent = 'Отправить голосовое';
            cancel.hidden = false;
            let seconds = 0;
            status.textContent = 'Идёт запись…';
            timer = setInterval(function () {
                seconds++;
                status.textContent = 'Идёт запись, ' + seconds + ' с';
            }, 1000);
        } catch (error) {
            if (stream) stream.getTracks().forEach(track => track.stop());
            reset();
            status.textContent = 'Не удалось начать запись. Проверь микрофон и разрешение в браузере.';
        }
    };

    // карта учебного корпуса
    if (!window.ol) {
        document.getElementById('map').hidden = true;
        return;
    }

    const place = ol.proj.fromLonLat([37.4097, 55.8033]);
    const map = new ol.Map({
        target: 'map',
        layers: [new ol.layer.Tile({source: new ol.source.OSM()})],
        view: new ol.View({center: place, zoom: 17, maxZoom: 19})
    });

    map.getInteractions().forEach(function (interaction) {
        if (interaction instanceof ol.interaction.MouseWheelZoom) interaction.setActive(false);
    });

    const marker = document.createElement('div');
    marker.id = 'miem-marker';
    marker.textContent = 'МИЭМ НИУ ВШЭ\nМосква, ул. Таллинская, 34';
    map.addOverlay(new ol.Overlay({
        element: marker,
        position: place,
        positioning: 'bottom-center',
        offset: [0, -10],
        stopEvent: false
    }));
};
