Feature: Change the profile language
  As a visitor
  I want to change the profile language
  So that I can use the profile in my preferred language

  Background:
    Given user is already on profile page

  Scenario: Change profile language to English
    When user clicks English button
    Then English button is selected and displayed in green
    And all profile content has changed to English