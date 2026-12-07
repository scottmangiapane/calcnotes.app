import { useContext, useId, useRef } from 'react';

import { AppContext } from './App';
import { PRECISIONS } from './format-output';

import './PrecisionMenu.css';

const DESCRIPTIONS = {
  auto: 'Two decimals, more for small values',
  full: 'Up to 15 significant figures',
};

function label(precision) {
  if (precision === 'auto') {
    return 'Auto';
  }
  if (precision === 'full') {
    return 'Full';
  }
  return (precision === 0) ? '0' : '0.' + '0'.repeat(precision);
}

function PrecisionMenu() {
  const id = useId();
  const popoverRef = useRef(null);
  const { state, dispatch } = useContext(AppContext);

  function select(precision) {
    dispatch({ type: 'UPDATE_PRECISION', data: precision });
    popoverRef.current.hidePopover();
  }

  return (
    <span className='precision-menu'>
      <button
        aria-label={ `Rounding: ${label(state.precision)}` }
        className='precision-menu-button'
        popoverTarget={ id }
        type='button'>
        { label(state.precision) }
        <span aria-hidden='true' className='precision-menu-chevron' />
      </button>
      <span ref={ popoverRef } id={ id } className='precision-menu-list' popover='auto'>
        { PRECISIONS.map((precision) => (
          <button
            key={ precision }
            aria-pressed={ precision === state.precision }
            className={ (precision === state.precision)
              ? 'precision-menu-option precision-menu-option-selected'
              : 'precision-menu-option' }
            onClick={ () => select(precision) }
            type='button'>
            <span>{ label(precision) }</span>
            <span className='precision-menu-description'>
              { DESCRIPTIONS[precision] ?? '' }
            </span>
          </button>
        )) }
      </span>
    </span>
  );
}

export default PrecisionMenu;
