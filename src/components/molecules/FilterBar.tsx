"use client";

import React from "react";
import { Select } from "@/components/atoms/Select";
import { SearchBar } from "./SearchBar";

export interface FilterBarProps {
  search: string;
  onSearchChange: (val: string) => void;
  typeFilter: string;
  onTypeFilterChange: (val: string) => void;
  statusFilter: string;
  onStatusFilterChange: (val: string) => void;
  dateFilter: string;
  onDateFilterChange: (val: string) => void;
  sortBy: string;
  onSortByChange: (val: string) => void;
  searchInputRef?: React.RefObject<HTMLInputElement | null>;
}

export function FilterBar({
  search,
  onSearchChange,
  typeFilter,
  onTypeFilterChange,
  statusFilter,
  onStatusFilterChange,
  dateFilter,
  onDateFilterChange,
  sortBy,
  onSortByChange,
  searchInputRef,
}: FilterBarProps) {
  return (
    <div className="flex flex-col lg:flex-row lg:items-center gap-3">
      <div className="flex-1 min-w-[220px]">
        <SearchBar
          value={search}
          onChange={onSearchChange}
          inputRef={searchInputRef}
          placeholder="Filter by file, entity, GSTIN, or field..."
        />
      </div>

      <div className="flex flex-wrap items-center gap-2.5">
        <Select
          aria-label="Filter by document type"
          value={typeFilter}
          onChange={(e) => onTypeFilterChange(e.target.value)}
          options={[
            { label: "All Types", value: "ALL" },
            { label: "Tax Invoice", value: "Tax Invoice" },
            { label: "Purchase Order", value: "Purchase Order" },
            { label: "KYC / ID", value: "KYC / ID" },
            { label: "Bank Statement", value: "Bank Statement" },
            { label: "Utility Bill", value: "Utility Bill" },
            { label: "Delivery Challan", value: "Delivery Challan" },
            { label: "Form / Application", value: "Form / Application" },
            { label: "Contract / Legal", value: "Contract / Legal" },
            { label: "Resume / CV", value: "Resume / CV" },
            { label: "Medical Report", value: "Medical Report" },
            { label: "Custom Schema", value: "Custom Schema" },
          ]}
        />

        <Select
          aria-label="Filter by status"
          value={statusFilter}
          onChange={(e) => onStatusFilterChange(e.target.value)}
          options={[
            { label: "All Statuses", value: "ALL" },
            { label: "Processed", value: "Processed" },
            { label: "Needs Review", value: "Needs Review" },
            { label: "Approved", value: "Approved" },
            { label: "Rejected", value: "Rejected" },
          ]}
        />

        <Select
          aria-label="Filter by date range"
          value={dateFilter}
          onChange={(e) => onDateFilterChange(e.target.value)}
          options={[
            { label: "All Dates", value: "ALL" },
            { label: "Last 3 Days", value: "3D" },
            { label: "Last 7 Days", value: "7D" },
            { label: "Last 30 Days", value: "30D" },
          ]}
        />

        <Select
          aria-label="Sort documents"
          value={sortBy}
          onChange={(e) => onSortByChange(e.target.value)}
          options={[
            { label: "Newest First", value: "date_desc" },
            { label: "Oldest First", value: "date_asc" },
            { label: "Highest Confidence", value: "conf_desc" },
            { label: "Lowest Confidence", value: "conf_asc" },
          ]}
        />
      </div>
    </div>
  );
}
