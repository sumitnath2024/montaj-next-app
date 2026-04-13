// app/components/BlogFilterDrawer.js
"use client";

import { Fragment } from 'react';
import { Dialog, Transition } from '@headlessui/react';

export default function BlogFilterDrawer({ isOpen, onClose, options, selected, onChange, onClear }) {
  
  const renderOptions = (filterKey, optionList) => {
    // Special case for categories, as they are objects { id, name }
    if (filterKey === 'category') {
      return optionList.map((option) => (
        <button
          key={option.id}
          onClick={() => onChange(filterKey, option.id)}
          className={`px-3 py-1.5 text-sm rounded-full border ${
            selected[filterKey] === option.id
              ? 'bg-orange-600 text-white border-orange-600'
              : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'
          }`}
        >
          {option.name}
        </button>
      ));
    }
    
    // Default case for simple string arrays (like authors)
    return optionList.map((option) => (
      <button
        key={option}
        onClick={() => onChange(filterKey, option)}
        className={`px-3 py-1.5 text-sm rounded-full border ${
          selected[filterKey] === option
            ? 'bg-orange-600 text-white border-orange-600'
            : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'
        }`}
      >
        {option}
      </button>
    ));
  };

  return (
    <Transition.Root show={isOpen} as={Fragment}>
      <Dialog as="div" className="relative z-50" onClose={onClose}>
        <Transition.Child
          as={Fragment}
          enter="ease-in-out duration-500"
          enterFrom="opacity-0"
          enterTo="opacity-100"
          leave="ease-in-out duration-500"
          leaveFrom="opacity-100"
          leaveTo="opacity-0"
        >
          <div className="fixed inset-0 bg-gray-500 bg-opacity-75 transition-opacity" />
        </Transition.Child>

        <div className="fixed inset-0 overflow-hidden">
          <div className="absolute inset-0 overflow-hidden">
            <div className="pointer-events-none fixed inset-y-0 right-0 flex max-w-full pl-10">
              <Transition.Child
                as={Fragment}
                enter="transform transition ease-in-out duration-500 sm:duration-700"
                enterFrom="translate-x-full"
                enterTo="translate-x-0"
                leave="transform transition ease-in-out duration-500 sm:duration-700"
                leaveFrom="translate-x-0"
                leaveTo="translate-x-full"
              >
                <Dialog.Panel className="pointer-events-auto w-screen max-w-md">
                  <div className="flex h-full flex-col overflow-y-scroll bg-white shadow-xl">
                    <div className="flex items-center justify-between p-4 border-b">
                      <Dialog.Title className="text-xl font-bold text-gray-900">
                        <i className="fas fa-filter text-orange-500 mr-2"></i>
                        Filter Blog Posts
                      </Dialog.Title>
                      <button
                        type="button"
                        className="rounded-md text-gray-400 hover:text-gray-500"
                        onClick={onClose}
                      >
                        <span className="sr-only">Close panel</span>
                        <i className="fas fa-times fa-lg"></i>
                      </button>
                    </div>
                    
                    <div className="relative flex-1 p-6">
                      {/* Filter by Category */}
                      {options.category && options.category.length > 0 && (
                        <div className="mb-6">
                          <h3 className="text-lg font-semibold text-gray-800 mb-3">By Category</h3>
                          <div className="flex flex-wrap gap-2">
                            {renderOptions('category', options.category)}
                          </div>
                        </div>
                      )}

                      {/* Filter by Author */}
                      {options.author && options.author.length > 0 && (
                        <div className="mb-6">
                          <h3 className="text-lg font-semibold text-gray-800 mb-3">By Author</h3>
                          <div className="flex flex-wrap gap-2">
                            {renderOptions('author', options.author)}
                          </div>
                        </div>
                      )}
                    </div>
                    
                    <div className="border-t p-4 flex justify-end gap-3">
                      <button
                        type="button"
                        onClick={onClear}
                        className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 border border-transparent rounded-md hover:bg-gray-200"
                      >
                        Clear All
                      </button>
                      <button
                        type="button"
                        onClick={onClose}
                        className="px-6 py-2 text-sm font-medium text-white bg-orange-600 border border-transparent rounded-md shadow-sm hover:bg-orange-700"
                      >
                        Done
                      </button>
                    </div>
                  </div>
                </Dialog.Panel>
              </Transition.Child>
            </div>
          </div>
        </div>
      </Dialog>
    </Transition.Root>
  );
}