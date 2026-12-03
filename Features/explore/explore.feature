Feature: Explore destinations
  As a visitor
  I want to browse destination cards
  So that I can discover places to visit in Samosir

  Scenario: View destination cards from the home page
    Given user is on the home page
    When user clicks the explore button on the left sidebar
    Then the explore page is displayed successfully
    And the destination list is displayed in card format
    And each card displays the destination name, category, and location
    And destination images are displayed if available

  Scenario: Search destinations by name
    Given user is on the explore page
    When user clicks the search bar
    And user enters the keyword "Air terjun"
    Then the search results are updated successfully
    And the destination list displays destinations whose names match the search keyword

  Scenario: Open a destination from autocomplete suggestions
    Given user is on the explore page
    When user clicks the search bar
    And user enters the keyword "Air terjun"
    Then autocomplete suggestions related to the keyword are displayed
    When user selects the suggestion "Air Terjun Sampuran Efrata"
    Then the selected suggestion is applied successfully
    And destination details are displayed for the selected suggestion

  Scenario: Filter destinations by district and category
    Given user is on the explore page
    When user clicks the filters button
    And user selects "Pangururan" in the district section
    And user selects "Nature" in the category section
    Then the "Show places" button displays the number of matching destinations
    When user clicks the "Show places" button
    Then the destination list is updated successfully
    And all displayed destinations belong to the "Pangururan" district
    And all displayed destinations belong to the "Nature" category

  Scenario: Filter destinations by district
    Given user is on the explore page
    When user clicks the filters button
    And user selects "Pangururan" in the district section
    Then the "Show places" button displays the number of matching destinations
    When user clicks the "Show places" button
    Then the destination list is updated successfully
    And all displayed destinations belong to the "Pangururan" district

  Scenario: Filter destinations by category
    Given user is on the explore page
    When user clicks the filters button
    And user selects "Nature" in the category section
    Then the "Show places" button displays the number of matching destinations
    When user clicks the "Show places" button
    Then the destination list is updated successfully
    And all displayed destinations belong to the "Nature" category

  Scenario: Keep district and category filters active after reload
    Given user is on the explore page
    When user clicks the filters button
    And user selects "Pangururan" in the district section
    And user selects "Nature" in the category section
    And user clicks the "Show places" button
    And user reloads the page
    Then the selected filters remain active
    And the destination list displays the same results
    And the URL retains the selected filter parameters

  Scenario: Reset search and filters
    Given user is on the explore page
    And user has applied the search keyword "Aek Rangat"
    And user has applied the "Pangururan" district and "Nature" category filters
    And user clicks the filters button
    When user clicks the reset button
    And user clicks the "Show places" button after resetting filters
    Then the search keyword is cleared
    And all selected filters are cleared
    And the destination list is displayed without search and filters parameters
    And the URL is cleared of search and filter parameters

  Scenario: Search with no matching destinations
    Given user is on the explore page
    When user enters the keyword "Bali" in the search bar
    Then no destination cards are displayed
    And the "No destinations found" message is displayed
    And the reset button is displayed

  Scenario: Clear search from the no-results empty state
    Given user is on the explore page
    And no destinations match the search keyword "Bali"
    When user clicks the clear filters button in the empty state
    Then the search keyword is cleared
    And the destination list is displayed without search filtering
    And the URL is cleared of search filtering
