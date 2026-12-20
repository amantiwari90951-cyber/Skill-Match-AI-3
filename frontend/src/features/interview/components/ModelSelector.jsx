import { useCallback, useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Check } from "lucide-react";
import { AI_MODELS, DEFAULT_AI_MODEL_ID } from "../config/aiModels";
import ModelLogo from "./ModelLogo";
import "./model-selector.scss";

/**
 * Circular AI model selector opening an accessible upward-positioned listbox menu.
 */
export default function ModelSelector({
  value = DEFAULT_AI_MODEL_ID,
  onModelChange,
  models = AI_MODELS,
  disabled = false,
  size = "md",
}) {
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [coords, setCoords] = useState({ left: 12, bottom: 80, top: null, width: 300 });

  const triggerRef = useRef(null);
  const panelRef = useRef(null);
  const listboxRef = useRef(null);
  const listboxId = useId();

  const selectedModel = models.find((m) => m.id === value) || models[0];
  const selectedIndex = Math.max(
    0,
    models.findIndex((m) => m.id === selectedModel?.id)
  );

  // Preload all model logos so opening the dropdown never flickers.
  useEffect(() => {
    models.forEach((model) => {
      if (!model?.logo) return;
      const img = new window.Image();
      img.decoding = "async";
      img.src = model.logo;
    });
  }, [models]);

  const updatePosition = useCallback(() => {
    const trigger = triggerRef.current;
    if (!trigger) return;

    const rect = trigger.getBoundingClientRect();
    const width = Math.min(304, window.innerWidth - 24);
    const left = Math.max(12, Math.min(rect.left, window.innerWidth - width - 12));
    const spaceAbove = rect.top;
    const spaceBelow = window.innerHeight - rect.bottom;

    if (spaceAbove < 280 && spaceBelow > spaceAbove) {
      setCoords({ left, top: rect.bottom + 8, bottom: null, width });
    } else {
      setCoords({ left, top: null, bottom: window.innerHeight - rect.top + 8, width });
    }
  }, []);

  const closeMenu = useCallback((returnFocus = false) => {
    setOpen(false);
    if (returnFocus) {
      window.requestAnimationFrame(() => triggerRef.current?.focus());
    }
  }, []);

  const openMenu = useCallback(() => {
    if (disabled) return;
    updatePosition();
    setActiveIndex(selectedIndex);
    setOpen(true);
    window.requestAnimationFrame(() => listboxRef.current?.focus());
  }, [disabled, selectedIndex, updatePosition]);

  useEffect(() => {
    if (!open) return undefined;

    const handleOutside = (event) => {
      const target = event.target;
      if (triggerRef.current?.contains(target) || panelRef.current?.contains(target)) {
        return;
      }
      setOpen(false);
    };

    const handleViewportChange = () => {
      updatePosition();
    };

    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("touchstart", handleOutside);
    window.addEventListener("resize", handleViewportChange);
    window.addEventListener("scroll", handleViewportChange, true);

    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("touchstart", handleOutside);
      window.removeEventListener("resize", handleViewportChange);
      window.removeEventListener("scroll", handleViewportChange, true);
    };
  }, [open, updatePosition]);

  const isModelDisabled = (model) => Boolean(model?.comingSoon || !model?.available);

  const handleSelect = (model) => {
    if (!model || isModelDisabled(model)) return;
    onModelChange?.(model.id);
    closeMenu(true);
  };

  const handleTriggerKeyDown = (event) => {
    if (disabled) return;

    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (!open) {
        openMenu();
      }
    } else if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      if (open) {
        closeMenu(true);
      } else {
        openMenu();
      }
    }
  };

  const handleListboxKeyDown = (event) => {
    if (!models.length) return;

    if (event.key === "Escape") {
      event.preventDefault();
      closeMenu(true);
    } else if (event.key === "Tab") {
      setOpen(false);
    } else if (event.key === "ArrowDown") {
      event.preventDefault();
      setActiveIndex((prev) => (prev + 1) % models.length);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex((prev) => (prev - 1 + models.length) % models.length);
    } else if (event.key === "Home") {
      event.preventDefault();
      setActiveIndex(0);
    } else if (event.key === "End") {
      event.preventDefault();
      setActiveIndex(models.length - 1);
    } else if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      const targetModel = models[activeIndex];
      if (targetModel && !isModelDisabled(targetModel)) {
        handleSelect(targetModel);
      }
    }
  };

  const modelName = selectedModel?.name || "Select AI model";
  const activeOptionId = models[activeIndex] ? `${listboxId}-opt-${models[activeIndex].id}` : undefined;

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        className={`model-selector__trigger model-selector__trigger--${size} ${
          open ? "model-selector__trigger--open" : ""
        }`}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listboxId : undefined}
        aria-label={`Selected model: ${modelName}. Click to change model.`}
        title={modelName}
        disabled={disabled}
        onClick={() => (open ? closeMenu(false) : openMenu())}
        onKeyDown={handleTriggerKeyDown}
      >
        <span key={selectedModel?.id} className="model-selector__logo-swap">
          <ModelLogo model={selectedModel} variant="trigger" />
        </span>
      </button>

      {open &&
        createPortal(
          <div
            ref={panelRef}
            className="model-selector__panel"
            style={{
              left: `${coords.left}px`,
              ...(coords.top !== null ? { top: `${coords.top}px` } : { bottom: `${coords.bottom}px` }),
              width: `${coords.width}px`,
            }}
          >
            <div className="model-selector__header">Select AI model</div>
            <div
              ref={listboxRef}
              id={listboxId}
              role="listbox"
              tabIndex={-1}
              aria-label="Select AI model"
              aria-activedescendant={activeOptionId}
              className="model-selector__list"
              onKeyDown={handleListboxKeyDown}
            >
              {models.map((model, index) => {
                const isSelected = model.id === selectedModel?.id;
                const isActive = index === activeIndex;
                const isDisabled = isModelDisabled(model);

                return (
                  <div
                    key={model.id}
                    id={`${listboxId}-opt-${model.id}`}
                    role="option"
                    aria-selected={isSelected}
                    aria-disabled={isDisabled}
                    className={[
                      "model-selector__option",
                      isSelected ? "model-selector__option--selected" : "",
                      isActive ? "model-selector__option--focused" : "",
                      isDisabled ? "model-selector__option--disabled" : "",
                    ]
                      .filter(Boolean)
                      .join(" ")}
                    onMouseEnter={() => setActiveIndex(index)}
                    onClick={() => handleSelect(model)}
                  >
                    <ModelLogo model={model} variant="row" />
                    <span className="model-selector__name">{model.name}</span>
                    {isSelected ? (
                      <Check
                        size={16}
                        strokeWidth={2}
                        className="model-selector__check"
                        aria-hidden="true"
                      />
                    ) : isDisabled ? (
                      <span className="model-selector__soon">Soon</span>
                    ) : null}
                  </div>
                );
              })}
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
