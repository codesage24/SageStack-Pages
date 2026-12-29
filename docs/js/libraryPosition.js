export function chooseLibraryPosition(dialog, limit, fromBottom) {
    if (!dialog?.isConnected || dialog.open || limit < 1) return null;

    const form = dialog.querySelector("form");
    const input = form.elements.namedItem("position");
    const end = fromBottom ? "bottom" : "top";
    form.querySelector("label").textContent = `Position from the ${end}`;
    input.max = limit;
    dialog.querySelector("p").textContent = limit === 1
        ? "The library is empty. Use position 1."
        : `1 is the ${end} card. ${limit} is the ${fromBottom ? "top" : "bottom"} card.`;

    return chooseLibraryNumber(dialog, input, Math.min(2, limit), "put");
}

export function chooseLibraryNumber(dialog, input, initialValue, confirmValue) {
    input.value = initialValue;
    dialog.returnValue = "";
    dialog.showModal();
    input.select();
    return new Promise(resolve => {
        dialog.addEventListener("close", () => {
            resolve(dialog.returnValue === confirmValue && input.validity.valid ? input.valueAsNumber : null);
        }, { once: true });
    });
}
